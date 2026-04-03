'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { Download, X, Camera } from 'lucide-react';
import { useState } from 'react';
import jsPDF from 'jspdf';

// Wrap text into lines that fit within maxWidth chars
function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = current ? current + ' ' + word : word;
    }
  }
  if (current) lines.push(current.trim());
  return lines.length > 0 ? lines : [''];
}

export default function SnapshotToolbar() {
  const { isSnapshotMode, selectedSnapshotIds, clearSnapshots, activeChatId, chats } = useChatStore();
  const [isExporting, setIsExporting] = useState(false);

  const session = activeChatId ? chats[activeChatId] : null;

  if (!isSnapshotMode || !session) return null;

  const handleExport = async () => {
    if (selectedSnapshotIds.length === 0) return;
    setIsExporting(true);
    
    try {
      const selectedMsgs = session.messages.filter(m => selectedSnapshotIds.includes(m.id));
      const youIdentifier = session.youIdentifier
        || session.participants.find(p => p.toLowerCase() === 'you')
        || session.participants[1];

      // ── PDF setup ──────────────────────────────────────────────
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const PAGE_W = pdf.internal.pageSize.getWidth();
      const PAGE_H = pdf.internal.pageSize.getHeight();
      const MARGIN = 32;
      const BUBBLE_MAX_W = 320;
      const LINE_H = 14;        // line height in pt
      const BUBBLE_PAD = 10;
      const BUBBLE_RADIUS = 8;
      const FONT_SIZE_MSG = 11;
      const FONT_SIZE_META = 9;

      // Header
      pdf.setFillColor('#0b141a');
      pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');

      pdf.setFillColor('#202c33');
      pdf.rect(0, 0, PAGE_W, 44, 'F');
      pdf.setFontSize(14);
      pdf.setTextColor('#e9edef');
      pdf.text(session.title, MARGIN, 28);
      pdf.setFontSize(9);
      pdf.setTextColor('#8696a0');
      pdf.text(`${selectedMsgs.length} messages  •  Exported ${new Date().toLocaleDateString()}`, MARGIN, 40);

      let y = 60; // current Y cursor

      const ensurePage = (needed: number) => {
        if (y + needed > PAGE_H - MARGIN) {
          pdf.addPage();
          pdf.setFillColor('#0b141a');
          pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');
          y = MARGIN;
        }
      };

      let prevDate = '';
      let prevSender = '';

      for (const msg of selectedMsgs) {
        const isSystem = msg.type === 'system';
        const isSender = !isSystem && (
          msg.sender === youIdentifier || msg.sender?.toLowerCase() === 'you'
        );
        const displayDate = msg.displayDate || '';
        const time = msg.timestamp.split(',')[1]?.trim() || msg.timestamp;
        const isMedia = msg.type === 'media';

        // ── Date divider ──────────────────────────────────────────
        if (displayDate && displayDate !== prevDate) {
          ensurePage(24);
          pdf.setFontSize(9);
          pdf.setTextColor('#8696a0');
          const dw = pdf.getTextWidth(displayDate) + 20;
          pdf.setFillColor('#182229');
          pdf.roundedRect((PAGE_W - dw) / 2, y, dw, 16, 4, 4, 'F');
          pdf.text(displayDate, (PAGE_W - pdf.getTextWidth(displayDate)) / 2, y + 11);
          y += 24;
          prevDate = displayDate;
          prevSender = '';
        }

        // ── System message ────────────────────────────────────────
        if (isSystem) {
          ensurePage(20);
          pdf.setFontSize(9);
          pdf.setTextColor('#8696a0');
          pdf.text(msg.message, PAGE_W / 2, y + 10, { align: 'center' });
          y += 20;
          prevSender = '';
          continue;
        }

        // ── Sender label (only when sender changes) ───────────────
        const showSenderLabel = !isSender && msg.sender && msg.sender !== prevSender;
        const messageText = isMedia
          ? `📷 ${msg.fileName || 'Media file'}`
          : (msg.message || '');

        const maxChars = Math.floor(BUBBLE_MAX_W / 6);
        const lines = wrapText(messageText, maxChars);

        const metaH = FONT_SIZE_META + 4;
        const textBlockH = lines.length * LINE_H;
        const senderH = showSenderLabel ? LINE_H + 2 : 0;
        const bubbleH = BUBBLE_PAD * 2 + senderH + textBlockH + metaH;

        ensurePage(bubbleH + 6);

        // ── Bubble background ─────────────────────────────────────
        const bubbleW = Math.min(
          pdf.getTextWidth(messageText.slice(0, maxChars)) + BUBBLE_PAD * 2 + 16,
          BUBBLE_MAX_W
        );
        const bubbleX = isSender ? PAGE_W - MARGIN - bubbleW : MARGIN;

        pdf.setFillColor(isSender ? '#005c4b' : '#202c33');
        pdf.roundedRect(bubbleX, y, bubbleW, bubbleH, BUBBLE_RADIUS, BUBBLE_RADIUS, 'F');

        let innerY = y + BUBBLE_PAD;

        // ── Sender name ───────────────────────────────────────────
        if (showSenderLabel) {
          pdf.setFontSize(FONT_SIZE_META);
          pdf.setTextColor('#53bdeb');
          pdf.text(msg.sender || '', bubbleX + BUBBLE_PAD, innerY + FONT_SIZE_META - 2);
          innerY += LINE_H + 2;
        }

        // ── Message lines ─────────────────────────────────────────
        pdf.setFontSize(FONT_SIZE_MSG);
        pdf.setTextColor('#e9edef');
        for (const line of lines) {
          pdf.text(line, bubbleX + BUBBLE_PAD, innerY + FONT_SIZE_MSG - 2);
          innerY += LINE_H;
        }

        // ── Timestamp + ticks ─────────────────────────────────────
        pdf.setFontSize(FONT_SIZE_META);
        pdf.setTextColor('#8696a0');
        const metaText = isSender ? `${time}  ✓✓` : time;
        pdf.text(
          metaText,
          bubbleX + bubbleW - BUBBLE_PAD,
          innerY + FONT_SIZE_META - 2,
          { align: 'right' }
        );

        y += bubbleH + 5;
        prevSender = msg.sender || '';
      }

      // Watermark footer on last page
      pdf.setFontSize(8);
      pdf.setTextColor('#2a3942');
      pdf.text('Generated by WhatIs · whatsapp chat reconstructor', PAGE_W / 2, PAGE_H - 12, { align: 'center' });

      pdf.save(`WhatsApp_${session.title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.pdf`);
      clearSnapshots();
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Export failed. Check console for details.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 h-16 bg-[#202c33] shadow-2xl z-[999] flex items-center justify-between px-6 border-b border-[#2a3942]">
      <div className="flex items-center gap-4">
        <button
          onClick={clearSnapshots}
          className="p-2 text-[#aebac1] hover:text-[#e9edef] rounded-full hover:bg-white/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-[#00a884]" />
          <span className="text-[#e9edef] font-medium">
            {selectedSnapshotIds.length > 0
              ? `${selectedSnapshotIds.length} message${selectedSnapshotIds.length > 1 ? 's' : ''} selected`
              : 'Click messages to select them'}
          </span>
        </div>
      </div>
      <button
        onClick={handleExport}
        disabled={selectedSnapshotIds.length === 0 || isExporting}
        className="flex items-center gap-2 bg-[#00a884] hover:bg-[#00bfa5] text-white px-5 py-2 rounded-lg font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg"
      >
        <Download className="w-4 h-4" />
        {isExporting ? 'Building PDF...' : 'Download PDF'}
      </button>
    </div>
  );
}
