'use client';

import Dropzone from '@/components/upload/Dropzone';
import ChatLayout from '@/components/chat/ChatLayout';
import { useChatStore } from '@/lib/stores/useChatStore';

export default function Home() {
  const chats = useChatStore(state => state.chats);

  // If no chats exist AT ALL, show dropzone fullscreen
  // Otherwise show ChatLayout (which handles sidebar and empty states)
  return Object.keys(chats).length === 0 ? <Dropzone /> : <ChatLayout />;
}
