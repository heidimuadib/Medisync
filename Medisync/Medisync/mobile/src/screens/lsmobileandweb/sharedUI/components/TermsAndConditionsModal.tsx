import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, ScrollView, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TermsAndConditionsModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function TermsAndConditionsModal({
  visible,
  onClose
}: TermsAndConditionsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <View style={styles.modal}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.titleContainer}>
                  <Ionicons name="document-text-outline" size={24} color="#3B82F6" />
                  <Text style={styles.title}>Terms and Conditions</Text>
                </View>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={true}>
                <Text style={styles.lastUpdated}>Last Updated: November 27, 2025</Text>
                
                <Text style={styles.sectionTitle}>1. Introduction and Acceptance of Terms</Text>
                <Text style={styles.text}>
                  Welcome to GSY Pharma ("we," "us," or "our"). By creating an account, accessing, or using our mobile application, website, and related services (collectively, the "Service"), you ("User," "you," or "your") agree to comply with and be legally bound by these Terms and Conditions ("Terms").
                </Text>
                <Text style={styles.text}>
                  PLEASE READ THESE TERMS CAREFULLY. IF YOU DO NOT AGREE TO THESE TERMS, YOU MAY NOT ACCESS OR USE THE SERVICE.
                </Text>

                <Text style={styles.sectionTitle}>2. Definitions</Text>
                <Text style={styles.text}>
                  <Text style={styles.bold}>"Account"</Text> means a registered user profile established for the use of the Service.{'\n'}
                  <Text style={styles.bold}>"Healthcare Provider"</Text> means any doctor, clinic, hospital, or other medical professional or institution listed on the Service.{'\n'}
                  <Text style={styles.bold}>"Content"</Text> means text, graphics, images, software, audio, video, information, and other materials.
                </Text>

                <Text style={styles.sectionTitle}>3. Medical Disclaimer - IMPORTANT</Text>
                <Text style={styles.text}>
                  GSY Pharma is a technology platform that facilitates the scheduling of appointments and management of health records. <Text style={styles.bold}>WE DO NOT PROVIDE MEDICAL ADVICE, DIAGNOSIS, OR TREATMENT.</Text>
                </Text>
                <Text style={styles.text}>
                  The content available through the Service is for informational purposes only and is not intended to be a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
                </Text>
                <Text style={styles.text}>
                  <Text style={styles.bold}>IF YOU THINK YOU MAY HAVE A MEDICAL EMERGENCY, CALL YOUR DOCTOR OR EMERGENCY SERVICES IMMEDIATELY.</Text> We do not recommend or endorse any specific tests, physicians, products, procedures, opinions, or other information that may be mentioned on the Service.
                </Text>

                <Text style={styles.sectionTitle}>4. Account Registration and Security</Text>
                <Text style={styles.text}>
                  4.1. <Text style={styles.bold}>Eligibility:</Text> You must be at least 18 years old to register for an Account. By registering, you represent and warrant that you are at least 18 years of age.
                </Text>
                <Text style={styles.text}>
                  4.2. <Text style={styles.bold}>Accuracy of Information:</Text> You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.
                </Text>
                <Text style={styles.text}>
                  4.3. <Text style={styles.bold}>Account Security:</Text> You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your Account. You agree to immediately notify us of any unauthorized use of your Account. We cannot and will not be liable for any loss or damage arising from your failure to comply with this section.
                </Text>

                <Text style={styles.sectionTitle}>5. Appointment Scheduling and Cancellations</Text>
                <Text style={styles.text}>
                  5.1. <Text style={styles.bold}>No Guarantee:</Text> While we strive to provide accurate availability information, we do not guarantee that a specific appointment time or Healthcare Provider will be available.
                </Text>
                <Text style={styles.text}>
                  5.2. <Text style={styles.bold}>Cancellations:</Text> You agree to adhere to the cancellation policies of the specific Healthcare Provider with whom you book. Failure to attend a scheduled appointment or late cancellations may result in fees or restrictions on your ability to book future appointments, subject to the Provider's policies.
                </Text>
                <Text style={styles.text}>
                  5.3. <Text style={styles.bold}>Provider Actions:</Text> Healthcare Providers reserve the right to reschedule or cancel appointments. GSY Pharma is not liable for any such changes or for any specialized care that the Provider may fail to deliver.
                </Text>

                <Text style={styles.sectionTitle}>6. Privacy and Data Protection</Text>
                <Text style={styles.text}>
                  Your privacy is critically important to us. Our collection, use, and disclosure of your personal information and health data are governed by our Privacy Policy. By using the Service, you consent to such processing and you warrant that all data provided by you is accurate. We implement industry-standard security measures to protect your data in compliance with applicable laws (e.g., Data Privacy Act, HIPAA where applicable).
                </Text>

                <Text style={styles.sectionTitle}>7. User Conduct and Prohibited Activities</Text>
                <Text style={styles.text}>
                  You agree not to engage in any of the following prohibited activities:
                </Text>
                <Text style={styles.text}>
                  • Using the Service for any illegal purpose or in violation of any local, state, national, or international law.{'\n'}
                  • Violating, or encouraging others to violate, any right of a third party, including by infringing or misappropriating any third-party intellectual property right.{'\n'}
                  • Posting, uploading, or distributing any Content that is unlawful, defamatory, libelous, inaccurate, or that a reasonable person could deem to be objectionable, profane, indecent, pornographic, harassing, threatening, embarrassing, hateful, or otherwise inappropriate.{'\n'}
                  • Interfering with security-related features of the Service.{'\n'}
                  • Attempting to access or search the Service or Content or download Content from the Service through the use of any engine, software, tool, agent, device, or mechanism other than the software and/or search agents provided by us or other generally available third-party web browsers.
                </Text>

                <Text style={styles.sectionTitle}>8. Intellectual Property Rights</Text>
                <Text style={styles.text}>
                  The Service and its original content (excluding Content provided by users), features, and functionality are and will remain the exclusive property of GSY Pharma and its licensors. The Service is protected by copyright, trademark, and other laws. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of GSY Pharma.
                </Text>

                <Text style={styles.sectionTitle}>9. Termination</Text>
                <Text style={styles.text}>
                  We may terminate or suspend your Account and bar access to the Service immediately, without prior notice or liability, under our sole discretion, for any reason whatsoever and without limitation, including but not limited to a breach of the Terms.
                </Text>

                <Text style={styles.sectionTitle}>10. Limitation of Liability</Text>
                <Text style={styles.text}>
                  IN NO EVENT SHALL GSY PHARMA, ITS DIRECTORS, EMPLOYEES, PARTNERS, AGENTS, SUPPLIERS, OR AFFILIATES, BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM (I) YOUR ACCESS TO OR USE OF OR INABILITY TO ACCESS OR USE THE SERVICE; (II) ANY CONDUCT OR CONTENT OF ANY THIRD PARTY ON THE SERVICE; (III) ANY CONTENT OBTAINED FROM THE SERVICE; AND (IV) UNAUTHORIZED ACCESS, USE OR ALTERATION OF YOUR TRANSMISSIONS OR CONTENT, WHETHER BASED ON WARRANTY, CONTRACT, TORT (INCLUDING NEGLIGENCE) OR ANY OTHER LEGAL THEORY, WHETHER OR NOT WE HAVE BEEN INFORMED OF THE POSSIBILITY OF SUCH DAMAGE.
                </Text>

                <Text style={styles.sectionTitle}>11. Disclaimer of Warranties</Text>
                <Text style={styles.text}>
                  YOUR USE OF THE SERVICE IS AT YOUR SOLE RISK. THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS. THE SERVICE IS PROVIDED WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT OR COURSE OF PERFORMANCE.
                </Text>

                <Text style={styles.sectionTitle}>12. Governing Law</Text>
                <Text style={styles.text}>
                  These Terms shall be governed and construed in accordance with the laws of the jurisdiction in which GSY Pharma operates, without regard to its conflict of law provisions. Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.
                </Text>

                <Text style={styles.sectionTitle}>13. Changes to Terms</Text>
                <Text style={styles.text}>
                  We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion.
                </Text>

                <Text style={styles.sectionTitle}>14. Contact Us</Text>
                <Text style={styles.text}>
                  If you have any questions about these Terms, please contact us at:
                </Text>
                <Text style={styles.text}>
                  <Text style={styles.bold}>Email:</Text> legal@gsypharma.online{'\n'}
                  <Text style={styles.bold}>Address:</Text> GSY Pharma Building, Cebu City, Philippines
                </Text>
                
                <View style={styles.spacer} />
              </ScrollView>

              {/* Footer */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={onClose}
                >
                  <Text style={styles.buttonText}>I Understand and Agree</Text>
                </TouchableOpacity>
              </View>
        </View>
      </View>
    </Modal>
  );
}

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 500,
    height: height * 0.8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  text: {
    fontSize: 15,
    color: '#4b5563',
    lineHeight: 24,
    marginBottom: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  button: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  spacer: {
    height: 20,
  },
  lastUpdated: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  bold: {
    fontWeight: '700',
    color: '#1f2937',
  }
});
