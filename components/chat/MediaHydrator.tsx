'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { get as idbGet } from 'idb-keyval';
import { useEffect } from 'react';

export default function MediaHydrator() {
  const activeChatId = useChatStore(state => state.activeChatId);
  const session = useChatStore(state => activeChatId ? state.chats[activeChatId] : null);
  const setTransientMediaUrl = useChatStore(state => state.setTransientMediaUrl);

  useEffect(() => {
    if (!activeChatId || !session) return;

    // We scan specifically for messages with `fileName` or `groupedFiles`
    // And hydrate them back into active runtime ObjectURLs.
    const hydrate = async () => {
       const missingMediaFiles = new Set<string>();

       session.messages.forEach(msg => {
          if (msg.type === 'media') {
             if (msg.groupedFiles) msg.groupedFiles.forEach(f => missingMediaFiles.add(f));
             else if (msg.fileName) missingMediaFiles.add(msg.fileName);
          }
       });

       for (const fileName of missingMediaFiles) {
          if (!session.mediaMap[fileName]) {
              try {
                  const blob = await idbGet(`media_${activeChatId}_${fileName}`);
                  if (blob instanceof Blob) {
                      const url = URL.createObjectURL(blob);
                      setTransientMediaUrl(activeChatId, fileName, url);
                  }
              } catch (e) {
                 console.error("Failed hydrating blob for", fileName);
              }
          }
       }
    };

    hydrate();
  }, [activeChatId, session, setTransientMediaUrl]);

  return null;
}
