import React from 'react';
import { useWindowDimensions } from 'react-native';
import { useChatLogic } from './shared/useChatLogic';
import ChatDesktopUI from './ChatDesktopUI';
import ChatMobileUI from './ChatMobileUI';

export default function ChatScreen() {
    // Get all logic and data from the shared hook
    const logicProps = useChatLogic();
    
    // Check the screen size
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1200;

    // Render the correct UI component and pass the logic down as props
    if (isDesktop) {
        return <ChatDesktopUI {...logicProps} />;
    }
    
    return <ChatMobileUI {...logicProps} />;
}
