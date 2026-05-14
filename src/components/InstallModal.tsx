import React from "react";
import { X, Monitor, Smartphone, Apple, Chrome, PlusSquare, Share } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InstallModal({ isOpen, onClose }: InstallModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#141414]/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-[#141414]/10 flex justify-between items-center bg-[#F5F5F0]">
               <h2 className="text-xl font-serif italic uppercase tracking-tight">Installation Guide</h2>
               <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-full"><X size={20} /></button>
            </div>

            <div className="p-8 overflow-y-auto space-y-12">
              {/* PC Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-3 text-[#141414]">
                  <Monitor size={24} />
                  <h3 className="text-lg font-bold uppercase tracking-wider">On Desktop (PC/Mac)</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="p-4 bg-[#141414]/5 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-widest bg-[#141414] text-white w-fit px-2 py-1">
                      <Chrome size={14} /> Chrome / Edge
                    </div>
                    <p className="text-sm text-[#141414]/70 leading-relaxed">
                      Look for the <PlusSquare size={16} className="inline mx-1" /> icon in the address bar (right side) and click <span className="font-bold underline">Install</span>.
                    </p>
                  </div>
                  <div className="p-4 bg-[#141414]/5 space-y-2">
                    <div className="font-bold text-xs uppercase tracking-widest bg-[#141414]/20 text-[#141414] w-fit px-2 py-1">
                      Benefits
                    </div>
                    <ul className="text-sm text-[#141414]/70 list-disc list-inside space-y-1">
                      <li>Offline Access via Desktop Shortcut</li>
                      <li>Immersive Full-Screen Experience</li>
                      <li>Native System Notifications</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Mobile Section */}
              <section className="space-y-4">
                <div className="flex items-center gap-3 text-[#141414]">
                  <Smartphone size={24} />
                  <h3 className="text-lg font-bold uppercase tracking-wider">On Mobile (iOS/Android)</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="p-4 bg-[#141414]/5 space-y-2 border-l-4 border-[#141414]">
                    <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-widest text-[#141414]">
                      <Apple size={14} /> iOS (iPhone/iPad)
                    </div>
                    <p className="text-sm text-[#141414]/70 leading-relaxed">
                      Tap the <Share size={16} className="inline mx-1" /> <span className="font-bold">Share</span> button in Safari, then scroll down and select <span className="font-bold underline">Add to Home Screen</span>.
                    </p>
                  </div>
                  <div className="p-4 bg-[#141414]/5 space-y-2 border-l-4 border-[#141414]">
                    <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-widest text-[#141414]">
                      <Smartphone size={14} /> Android (Chrome)
                    </div>
                    <p className="text-sm text-[#141414]/70 leading-relaxed">
                      Tap the <span className="font-bold">three dots ⋮</span> menu and select <span className="font-bold underline">Install App</span> or <span className="font-bold">Add to Home Screen</span>.
                    </p>
                  </div>
                </div>
              </section>

              <div className="p-6 border border-[#141414]/10 bg-[#F5F5F0] text-center">
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#141414]/40">
                  Zenith Scheduler is a Progressive Web App (PWA)
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
