# Logic Analysis: Messaging and Calling in MediSync

In MediSync, the communication system is designed around a **Unified Clinic Team** model, where the Staff and the Doctor operate as a single entity ("one man") from the patient's perspective. This ensures seamless continuity of care and efficient communication.

---

## 🏗️ Core Architecture: The "Unified Team" Model

### 1. Shared Conversations
Instead of isolated 1-on-1 chats, conversations between a **Patient** and a **Staff/Doctor** are linked within the same context.
- **Participants:** A typical thread involves a Patient, a Staff member, and an assigned Doctor.
- **Team Recipients:** Every message sent in a patient-clinic thread is recorded for *all* team members in the `message_recipients` table.

### 2. The `sent_via_staff_id` Mechanism
This field in the `messages` table is the "glue" that binds the doctor and staff:
- When a **Doctor** sends a message to a patient, it is usually tagged with a `sent_via_staff_id`.
- This ensures the message appears in the same UI thread the patient is using (their conversation with the clinic/staff).
- Even if the Doctor replies directly, the system can infer the staff context to keep the thread consistent.

### 3. Synchronized State (Shared Read Status)
- **Team Read Sync:** If *any* team member (Staff or Doctor) reads a message from a patient, the system can mark it as read for the **entire team**.
- **Outgoing Sync:** When a staff member or doctor sends a reply, all previous unread messages from the patient are automatically marked as read for the whole team.

---

## 💬 Messaging Flows

### 🅰️ Patient ↔ Staff (Direct)
The standard channel for appointments, inquiries, and general support.
- **Sender:** Patient
- **Receiver:** Staff
- **Backend Action:** Notifies both Staff and the assigned Doctor via Socket.io.

### 🅱️ Staff ↔ Doctor (Internal)
Private internal communication between team members.
- **Sender:** Staff/Doctor
- **Receiver:** Doctor/Staff
- **Backend Action:** Handled as a standard 1-on-1 chat, typically not visible to the patient.

### 🅾️ Patient ↔ Doctor (via Staff)
The flow where the interaction feels like "one man."
- **Scenario:** A patient asks a clinical question. The Staff receives it. The Doctor sees it in the monitoring view and replies.
- **Logic:**
  1. Doctor sends `chat:message` event.
  2. Backend sets `sender_id = DoctorID` and `sent_via_staff_id = StaffID`.
  3. Patient receives the message as part of their existing chat with the clinic.
  4. Both Staff and Doctor see the updated history instantly.

---

## 📞 Calling Logic (Unified Signaling)

### 1. Multi-Target Signaling
When a **Patient** initiates a call to a Staff member:
- The backend identifies the assigned Doctor for that Staff member.
- Both the **Staff** and the **Doctor** receive the `call:offer` socket event simultaneously.
- Either party can "pick up" the call. When one person answers, the UI dismisses the call for the other team member.

### 2. Call Continuity and "Takeover"
- **Continuity:** If a Staff member is currently on a call with a Patient, the Doctor can join or "take over" the session.
- **Logic:** The system uses a consistent `roomId` based on the Patient-Staff pair. If a second team member initiates a call in the same room, the backend handles the signaling to transition the session.

### 3. Unified Dismissal
- If a Patient cancels a call, or a team member declines it, a `call:dismissed` event is broadcast to the **entire team**, clearing the ringing UI for everyone at once.

---

## 🛠️ Technical Implementation Details

### Database Tables
- **`messages`**: Stores content, sender, media URLs, and `sent_via_staff_id`.
- **`message_recipients`**: Tracks who should see a message, their role (PATIENT, STAFF, DOCTOR), and read status.

### Socket Events
- `chat:message`: Unified event for sending all message types.
- `chat:read`: Marks messages as read (triggered by team sync logic).
- `call:initiate` / `call:offer`: Multi-broadcast signaling for incoming calls.
- `call:dismissed`: Team-wide UI cleanup for missed/declined calls.

---

## 💡 Summary of "Staff and Doctor act as one man"
- **Visibility:** The Doctor can monitor and participate in any Staff-Patient conversation.
- **Coordination:** Staff handles the logistics, while the Doctor provides clinical input, both using the same thread.
- **Accessibility:** Patients always have a single point of contact (the clinic staff), but with the direct expertise of the Doctor integrated behind the scenes.
