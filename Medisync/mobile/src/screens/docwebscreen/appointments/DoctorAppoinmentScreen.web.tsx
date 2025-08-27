import React, { useEffect, useState } from 'react';
import { Dimensions, Platform } from 'react-native';
import { useDALogic } from './shared/useDALogic';
import MobileUI from './MobileUI';
import DesktopUI from './DesktopUI';

const getInitialIsMobile = () => {
  const { width, height } = Dimensions.get('window');
  const uaMobile =
    Platform.OS === 'web' &&
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  return uaMobile || width < 768 || height < 600;
};

export default function DoctorAppoinmentScreen() {
  const [isMobile, setIsMobile] = useState<boolean>(getInitialIsMobile());
  const logic = useDALogic();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onResize = () => {
      const { width, height } = Dimensions.get('window');
      const uaMobile =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobile(uaMobile || width < 768 || height < 600);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isMobile ? <MobileUI {...logic} /> : <DesktopUI {...logic} />;
}

