export interface ParsedMessage {
  id: string;
  timestamp: string;
  sender: string | null;
  message: string;
  type: 'text' | 'media' | 'system';
  fileName?: string;
  displayDate?: string;
  quote?: string;
  groupedFiles?: string[];
  reactions?: { emoji: string; sender: string }[];
}

export function parseWhatsAppChat(text: string): ParsedMessage[] {
  const lines = text.split('\n');
  const messages: ParsedMessage[] = [];
  
  // WhatsApp iOS injects invisible LTR unicode characters. We must strip them.
  const cleanLine = (l: string) => l.replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();

  // Very loose iOS Regex: [Date Time] Sender: Message
  const iosRegex = /^\[([^\]]+)\] (.*?): (.*)$/;
  // Very loose Android Regex: Date separator Time - Sender: Message (must start with digits and common date separators)
  const androidRegex = /^(\d{1,4}[\/\.-]\d{1,2}[\/\.-]\d{1,4}.*?) - (.*?): (.*)$/;
  
  // System messages
  const iosSystemRegex = /^\[([^\]]+)\] (.*)$/;
  const androidSystemRegex = /^(\d{1,4}[\/\.-]\d{1,2}[\/\.-]\d{1,4}.*?) - (.*)$/;

  let currentMessage: ParsedMessage | null = null;
  let counter = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = cleanLine(lines[i]);
    if (!line) continue;

    const match = line.match(iosRegex) || line.match(androidRegex);
    
    if (match) {
      if (currentMessage) {
        messages.push(currentMessage);
      }
      
      // Match arrays from both regexes will put Date in index 1, Sender in 2, Msg in 3.
      const ts = match[1].trim();
      const sender = match[2].trim();
      const msgText = match[3].trim();
      
      let type: 'text' | 'media' | 'system' = 'text';
      let fileName: string | undefined = undefined;
      
      const loweredMsg = msgText.toLowerCase();
      if (loweredMsg.includes('<media omitted>') || loweredMsg.includes('image omitted') || loweredMsg.includes('sticker omitted') || loweredMsg.includes('attached')) {
        type = 'media';
      }
      
      // Look for a realistic filename to map against the ZIP contents later
      const fileMatch = msgText.match(/([a-zA-Z0-9_\-\s]+\.(?:jpg|jpeg|png|mp4|opus|webp|gif|pdf|docx?))/i);
      if (fileMatch) {
         type = 'media';
         fileName = fileMatch[1].trim();
      }

      currentMessage = {
        id: `msg-${counter++}`,
        timestamp: ts,
        sender: sender,
        message: msgText,
        type,
        fileName,
      };
      continue;
    }

    // Check system messages if not a standard user message
    const systemMatch = line.match(iosSystemRegex) || line.match(androidSystemRegex);
    // Ensure we don't accidentally parse normal messages with colons as system
    if (systemMatch && !systemMatch[2].includes(': ')) {
       if (currentMessage) messages.push(currentMessage);
       
       currentMessage = {
         id: `msg-${counter++}`,
         timestamp: systemMatch[1].trim(),
         sender: null,
         message: systemMatch[2].trim(),
         type: 'system',
       };
       continue;
    }

    // Multiline continuation
    if (currentMessage) {
      currentMessage.message += '\n' + line;
    }
  }

  if (currentMessage) {
    messages.push(currentMessage);
  }

  // Phase 10: Heuristic Quote extraction for iOS/Desktop multi-line dumps
  for (let msg of messages) {
     if (msg.type === 'text' && msg.message.startsWith('> ')) {
        const lineParts = msg.message.split('\n');
        let quoteLines = [];
        let restLines = [];
        for (const l of lineParts) {
           if (l.startsWith('> ')) quoteLines.push(l.replace(/^> /, ''));
           else restLines.push(l);
        }
        if (quoteLines.length > 0 && restLines.length > 0) {
           msg.quote = quoteLines.join('\n').trim();
           msg.message = restLines.join('\n').trim();
        }
     }
  }

  // Auto-detect chronological format globally (MM/DD vs DD/MM) by iterating over dataset
  let isMMDD = false; 
  for (const msg of messages) {
     const ts = msg.timestamp.includes(',') ? msg.timestamp.split(',')[0] : msg.timestamp.split(' ')[0];
     const parts = ts.replace(/^[^\d]+|[^\d]+$/g, '').split(/[\/\.-]/);
     if (parts.length === 3) {
        if (Number(parts[0]) > 12) { isMMDD = false; break; } // e.g. 25/12/23
        if (Number(parts[1]) > 12) { isMMDD = true; break; }  // e.g. 12/25/23
     }
  }

  // Compile exact display dates
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let msg of messages) {
       const ts = msg.timestamp.includes(',') ? msg.timestamp.split(',')[0] : msg.timestamp.split(' ')[0];
       const parts = ts.replace(/^[^\d]+|[^\d]+$/g, '').split(/[\/\.-]/);
       if (parts.length === 3) {
           let [p1, p2, p3] = parts.map(Number);
           let year = p3;
           if (year < 100) year += 2000;
           
           // edge case: YYYY/MM/DD
           if (p1 > 2000 && p3 < 31) {
               year = p1; p1 = p2; p2 = p3;
           }

           let day = p1, month = p2; 
           if (isMMDD) { month = p1; day = p2; }
           
           const d = new Date(year, month - 1, day);
           if (!isNaN(d.getTime())) {
               msg.displayDate = `${dayNames[d.getDay()]}, ${day} ${monthNames[d.getMonth()]}`;
           } else {
               msg.displayDate = ts;
           }
       } else {
           msg.displayDate = ts;
       }
  }
  // Phase 14: Dynamic Album Media Clustering Post-Processor
  const clusteredMessages: ParsedMessage[] = [];
  for (let i = 0; i < messages.length; i++) {
     const msg = messages[i];
     if (msg.type === 'media' && msg.fileName && (!msg.message || msg.message.indexOf('<Media omitted>') !== -1 || msg.message.trim().length <= 5)) {
        // Look ahead clustering algorithm
        const cluster = [msg.fileName];
        let j = i + 1;
        while (j < messages.length) {
           const nextMsg = messages[j];
           if (nextMsg.type === 'media' && 
               nextMsg.sender === msg.sender && 
               nextMsg.fileName && 
               (!nextMsg.message || nextMsg.message.indexOf('<Media omitted>') !== -1 || nextMsg.message.trim().length <= 5) &&
               nextMsg.timestamp.slice(0, 16) === msg.timestamp.slice(0, 16)) // Precise identical minute bounding
           {
               cluster.push(nextMsg.fileName);
               j++;
           } else {
               break;
           }
        }
        
        if (cluster.length > 1) {
           msg.groupedFiles = cluster;
           msg.fileName = undefined;
           clusteredMessages.push(msg);
           i = j - 1; // Leap forwards bypassing consumed indices
           continue;
        }
     }
     clusteredMessages.push(msg);
  }

  // Phase 18: Emoji Reaction Historical Re-Attachment
  const finalMessages: ParsedMessage[] = [];
  const reactionRegex = /Reacted (.*?) to: (.*)$/;

  for (let i = 0; i < clusteredMessages.length; i++) {
     const msg = clusteredMessages[i];
     if (msg.type === 'text' && msg.message) {
         const match = msg.message.trim().match(reactionRegex);
         if (match) {
             const emoji = match[1];
             const targetTextPart = match[2].replace(/^"|"$/g, '').trim(); // Remove quotes

             // Walk backwards to find the message this reacts to
             let found = false;
             for (let prev = finalMessages.length - 1; prev >= Math.max(0, finalMessages.length - 100); prev--) {
                 const targetMsg = finalMessages[prev];
                 if (targetMsg.message && targetMsg.message.includes(targetTextPart)) {
                     if (!targetMsg.reactions) targetMsg.reactions = [];
                     targetMsg.reactions.push({ emoji, sender: msg.sender || 'Unknown' });
                     found = true;
                     break;
                 }
             }

             if (found) continue; // If successfully re-attached, drop this node from timeline
         }
     }
     finalMessages.push(msg);
  }

  return finalMessages;
}
