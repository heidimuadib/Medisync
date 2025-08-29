import React, { ChangeEvent, KeyboardEvent } from 'react';

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  onTyping?: () => void;
};

export default function DesktopInput({ value, onChange, onSend, onTyping }: Props) {
  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onSend();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    onTyping?.();
  };

  return (
    <div className="desktop-chat-input">
      <div className="desktop-chat-input-wrapper">
        <input
          className="desktop-chat-input-field"
          type="text"
          placeholder="Type your message..."
          value={value}
          onChange={handleChange}
          onKeyPress={handleKeyPress}
        />
        <button className="desktop-chat-send-btn" onClick={onSend} disabled={!value.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}
