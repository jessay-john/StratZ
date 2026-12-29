import { useEffect } from 'react';
import { marketSocket } from '@/services/socketService';

/** Subscribe to a WebSocket channel while the component is mounted (reference counted). */
export function useChannel(channel: string | null | undefined): void {
  useEffect(() => {
    if (!channel) return;
    marketSocket.retain(channel);
    return () => marketSocket.release(channel);
  }, [channel]);
}

export function useChannels(channels: string[]): void {
  const key = channels.join('|');
  useEffect(() => {
    const list = key ? key.split('|') : [];
    list.forEach((c) => marketSocket.retain(c));
    return () => list.forEach((c) => marketSocket.release(c));
  }, [key]);
}
