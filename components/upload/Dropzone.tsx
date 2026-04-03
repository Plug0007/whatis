'use client';

import { useState } from 'react';
import { UploadCloud, FileText, AlertCircle } from 'lucide-react';
import { parseWhatsAppChat } from '@/lib/parser/whatsappParser';
import { useChatStore } from '@/lib/stores/useChatStore';
import JSZip from 'jszip';
import { set as idbSet } from 'idb-keyval';

export default function Dropzone() {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const addChatSession = useChatStore((state) => state.addChatSession);
  const setUploading = useChatStore((state) => state.setUploading);
  const isUploading = useChatStore((state) => state.isUploading);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.name.endsWith('.txt') && !file.name.endsWith('.zip')) {
      setError('Please upload a valid .txt or .zip WhatsApp export file.');
      return;
    }
    
    setUploading(true);
    
    try {
      if (file.name.endsWith('.txt')) {
        const text = await file.text();
        setTimeout(() => {
          const parsed = parseWhatsAppChat(text);
          if (parsed.length === 0) setError('Could not parse any messages.');
          else addChatSession(Date.now().toString(), file.name, parsed, {});
          setUploading(false);
        }, 50);
      } else if (file.name.endsWith('.zip')) {
        const jszip = new JSZip();
        const zip = await jszip.loadAsync(file);
        
        let txtContent = '';
        const mediaMap: Record<string, string> = {};
        const promises: Promise<void>[] = [];
        
        const chatId = Date.now().toString();

        zip.forEach((relativePath, zipEntry) => {
          const fileName = zipEntry.name.split('/').pop() || zipEntry.name;
          if (fileName.endsWith('.txt')) {
            promises.push(zipEntry.async('text').then(t => { txtContent = t; }));
          } else {
            promises.push(
              zipEntry.async('blob').then(async blob => {
                 let correctedBlob = blob;
                 if (fileName.endsWith('.opus')) correctedBlob = new Blob([blob], { type: 'audio/webm' }); 
                 await idbSet(`media_${chatId}_${fileName}`, correctedBlob);
                 mediaMap[fileName] = URL.createObjectURL(correctedBlob);
              })
            );
          }
        });
        
        await Promise.all(promises);
        
        if (!txtContent) {
           setError('No text file found inside the ZIP archive.');
           setUploading(false);
        } else {
           setTimeout(() => {
             const parsed = parseWhatsAppChat(txtContent);
             addChatSession(chatId, file.name, parsed, mediaMap);
             setUploading(false);
           }, 50);
        }
      }
    } catch (e) {
      setError('Failed to extract the file archive.');
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-app-background p-4 w-full h-full">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-light text-primary-title mb-3">WhatIs <span className="font-semibold text-message-out">Reconstructor</span></h1>
          <p className="text-secondary text-lg">Turn your exported WhatsApp histories back into a readable UI privately.</p>
        </div>

        <div 
          onDragOver={(e) => { e.preventDefault(); setIsDragActive(true); }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-2xl p-16 text-center break-words flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer
            ${isDragActive ? 'border-unread-marker-background bg-unread-marker-background/10' : 'border-border-default bg-panel-header-background/50 hover:border-secondary'}
          `}
        >
          {isUploading ? (
            <div className="flex flex-col items-center animate-pulse">
              <FileText className="w-16 h-16 text-unread-marker-background mb-4" />
              <p className="text-xl text-primary-title">Parsing Thousands of Messages...</p>
              <p className="text-secondary mt-2 text-sm">Large chats may take a few seconds.</p>
            </div>
          ) : (
            <>
              <UploadCloud className={`w-20 h-20 mb-6 flex-shrink-0 ${isDragActive ? 'text-unread-marker-background' : 'text-secondary'}`} />
              <p className="text-2xl font-medium text-primary-title mb-2">Drag & drop your chat export here</p>
              <p className="text-secondary mb-8">or click to browse your files (must be .txt or .zip)</p>
              
              <label className="cursor-pointer bg-message-out hover:brightness-110 text-white px-8 py-3 rounded-full font-medium transition-all shadow-lg shadow-message-out/20">
                Browse Files
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".txt,.zip" 
                  onChange={handleChange} 
                />
              </label>
            </>
          )}
        </div>

        {error && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3 text-red-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
