import { useEffect, useState } from 'react';

export interface DevicePerformanceProfile {
  lowPowerMode: boolean;
  reducedMotion: boolean;
  maxDpr: number;
  particleCount: number;
}

export function useDevicePerformance(): DevicePerformanceProfile {
  const [profile, setProfile] = useState<DevicePerformanceProfile>(() => {
    if (typeof window === 'undefined') {
      return { lowPowerMode: false, reducedMotion: false, maxDpr: 2, particleCount: 900 };
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const cores = navigator.hardwareConcurrency || 4;
    const lowPower = reduced || isMobile || cores <= 4;
    return {
      lowPowerMode: lowPower,
      reducedMotion: reduced,
      maxDpr: lowPower ? 1.25 : 2,
      particleCount: lowPower ? 320 : 950,
    };
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const reduced = media.matches;
      const isMobile = window.innerWidth < 768;
      const cores = navigator.hardwareConcurrency || 4;
      const lowPower = reduced || isMobile || cores <= 4;
      setProfile({
        lowPowerMode: lowPower,
        reducedMotion: reduced,
        maxDpr: lowPower ? 1.25 : 2,
        particleCount: lowPower ? 320 : 950,
      });
    };

    window.addEventListener('resize', update);
    media.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      media.removeEventListener('change', update);
    };
  }, []);

  return profile;
}
