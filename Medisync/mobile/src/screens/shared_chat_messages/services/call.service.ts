// Service for call features will go here
// (No networkConfig import needed unless you add API calls)

export function startCall(participantId: string) {
  // TODO: Integrate with real call signaling (WebRTC, etc.)
  console.log('Starting call with', participantId);
}

export function endCall() {
  // TODO: Integrate with real call signaling
  console.log('Ending call');
}

export function mute() {
  // TODO: Integrate with real audio stream
  console.log('Muted');
}

export function unmute() {
  // TODO: Integrate with real audio stream
  console.log('Unmuted');
}

export function enableVideo() {
  // TODO: Integrate with real video stream
  console.log('Video enabled');
}

export function disableVideo() {
  // TODO: Integrate with real video stream
  console.log('Video disabled');
}

export function toggleSpeaker() {
  // TODO: Integrate with real audio output
  console.log('Speaker toggled');
}
