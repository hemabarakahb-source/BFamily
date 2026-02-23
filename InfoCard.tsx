import React, { useState, useEffect } from 'react';
import { FamilyMember } from '../types';
import { generateBio, translateName } from '../services/geminiService';
import PhotoHandler from './PhotoHandler';

interface InfoCardProps {
  member: FamilyMember;
  allMembers?: FamilyMember[];
  isOpen: boolean;
  onClose: () => void;
  onUpdateMember: (id: string, updates: Partial<FamilyMember>) => void;
  onAddChild: () => void;
  onRemoveMember: () => void;
  onAddPartner: (name: string) => void;
  onRemovePartner: (name: string) => void;
  isEditingAllowed: boolean;
}

const InfoCard: React.FC<InfoCardProps> = ({ 
  member, 
  allMembers = [], 
  isOpen, 
  onClose, 
  onUpdateMember, 
  onAddChild, 
  onRemoveMember,
  onAddPartner,
  onRemovePartner,
  isEditingAllowed
}) => {
  const [isBioLoading, setIsBioLoading] = useState(false);
  const [localBio, setLocalBio] = useState(member.bio || '');
  const [isTranslating, setIsTranslating] = useState(false);
  const [showContent, setShowContent] = useState(false);
  
  // Spouse Modal State
  const [isSpouseModalOpen, setIsSpouseModalOpen] = useState(false);
  const [spouseSearchTerm, setSpouseSearchTerm] = useState('');

  // Stagger animation state
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setShowContent(true), 150);
      return () => clearTimeout(timer);
    } else {
      setShowContent(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setLocalBio(member.bio || '');
  }, [member.bio, member.id]);

  if (!isOpen && !showContent) return null;

  const handleGenerateBio = async () => {
    if (!isEditingAllowed) return;
    setIsBioLoading(true);
    const partnersText = member.partners && member.partners.length > 0 ? `Partners: ${member.partners.join(', ')}` : '';
    const bio = await generateBio(member.name, `Born in ${member.birthDate || 'unknown'}. ${partnersText}.`);
    setLocalBio(bio);
    onUpdateMember(member.id, { bio });
    setIsBioLoading(false);
  };

  const handlePhotoUpdate = (newUrl: string) => {
    if (!isEditingAllowed) return;
    onUpdateMember(member.id, { photoUrl: newUrl });
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditingAllowed) return;
    onUpdateMember(member.id, { name: e.target.value });
  };

  const handleNameBlur = async () => {
    if (!isEditingAllowed) return;
    if (member.name) {
      setIsTranslating(true);
      const arabic = await translateName(member.name);
      if (arabic) {
        onUpdateMember(member.id, { arabicName: arabic });
      }
      setIsTranslating(false);
    }
  };

  const handleFieldChange = (field: keyof FamilyMember, value: string) => {
    if (!isEditingAllowed) return;
    onUpdateMember(member.id, { [field]: value });
  };

  const submitAddSpouse = () => {
    if (spouseSearchTerm.trim()) {
      onAddPartner(spouseSearchTerm.trim());
      setSpouseSearchTerm('');
      setIsSpouseModalOpen(false);
    }
  };

  const staggerClass = (delay: number) => `transition-all duration-500 ease-smooth transform ${showContent ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`;

  // Common styling for inputs to make them look good in both states
  const inputBaseClasses = `w-full bg-transparent text-slate-200 font-medium placeholder-slate-600 transition-colors ${
    isEditingAllowed 
      ? 'focus:outline-none focus:border-b focus:border-gold-500/50' 
      : 'cursor-default border-none'
  }`;

  const formatPhoneNumber = (phone: string | undefined) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length >= 10) {
      const country = cleaned.slice(0, -10);
      return `${country ? '+' + 'X'.repeat(country.length) + ' ' : ''}(XXX) XXX-XXXX`;
    }
    return phone.replace(/\d/g, 'X');
  };

  return (
    <>
      {/* Main Side Panel */}
      <div 
        className={`fixed inset-y-0 right-0 w-full md:w-[520px] bg-slate-900/95 backdrop-blur-2xl border-l border-slate-700/50 shadow-2xl transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] z-40 overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        
        {/* Header with Close Button */}
        <div className="sticky top-0 right-0 z-20 flex justify-end p-4 bg-gradient-to-b from-slate-900/90 to-transparent">
          <button onClick={onClose} className="p-2 rounded-full bg-slate-800/50 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors backdrop-blur-md">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-8 pb-12 pt-2">
          {/* Profile Image Area */}
          <div className={`flex flex-col items-center mb-8 ${staggerClass(0)} delay-[0ms]`}>
            <div className="relative group">
              <div className="w-48 h-48 rounded-2xl border-4 border-gold-500/30 overflow-hidden shadow-2xl bg-slate-800 flex items-center justify-center relative transition-transform duration-500 group-hover:scale-[1.02]">
                {member.photoUrl ? (
                  <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-6xl text-slate-600 font-display font-bold">{member.name.charAt(0)}</span>
                )}
              </div>
              <div className="absolute -top-2 -left-2 w-8 h-8 border-t-4 border-l-4 border-gold-500 rounded-tl-lg pointer-events-none"></div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 border-b-4 border-r-4 border-gold-500 rounded-br-lg pointer-events-none"></div>
            </div>
            
            <div className="mt-6 w-full text-center space-y-2">
              <div className="relative group">
                <input 
                  type="text" 
                  value={member.name} 
                  onChange={handleNameChange}
                  onBlur={isEditingAllowed ? handleNameBlur : undefined}
                  readOnly={!isEditingAllowed}
                  className={`bg-transparent text-3xl font-display font-bold text-white text-center w-full border-b hover:border-slate-600 transition-colors pb-1 ${
                    isEditingAllowed 
                      ? 'border-transparent focus:border-gold-500 focus:outline-none' 
                      : 'border-transparent cursor-default'
                  }`}
                  placeholder="Full Name"
                />
                {isEditingAllowed && (
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 absolute top-full left-0 w-full text-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Edit to translate</span>
                )}
              </div>
              
              <div className="pt-2">
                <input 
                   type="text"
                   value={member.arabicName || ''}
                   onChange={(e) => handleFieldChange('arabicName', e.target.value)}
                   readOnly={!isEditingAllowed}
                   className={`bg-transparent text-xl font-serif text-gold-400 text-center w-full border-b transition-colors ${
                       isEditingAllowed 
                         ? 'border-transparent hover:border-slate-600 focus:border-gold-500 focus:outline-none' 
                         : 'border-transparent cursor-default'
                   }`}
                   placeholder={isEditingAllowed ? "الاسم العربي" : ""}
                   dir="rtl"
                />
                {isTranslating && <span className="text-xs text-gold-400 animate-pulse block mt-1">Translating...</span>}
              </div>
            </div>
          </div>

          {/* Tree Actions (Only if Admin) */}
          {isEditingAllowed && (
            <div className={`grid grid-cols-2 gap-4 mb-8 ${staggerClass(100)} delay-[100ms]`}>
              <button 
                onClick={onAddChild}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800/80 hover:bg-slate-700 border border-slate-600 hover:border-slate-500 rounded-lg text-slate-200 transition-all active:scale-95 text-sm font-semibold shadow-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gold-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                Add Child
              </button>
              <button 
                onClick={onRemoveMember}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800/80 hover:bg-red-900/20 border border-slate-600 hover:border-red-500/50 rounded-lg text-slate-200 hover:text-red-400 transition-all active:scale-95 text-sm font-semibold shadow-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Remove Person
              </button>
            </div>
          )}

          {/* Details Form */}
          <div className={`space-y-4 mb-8 ${staggerClass(200)} delay-[200ms]`}>
            <h4 className="text-sm uppercase tracking-widest text-slate-500 font-semibold mb-2">Details</h4>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-slate-800/40 rounded-lg p-3 border border-slate-700 transition-colors">
                 <label className="text-xs text-slate-500 block mb-1">Birth Year</label>
                 <input 
                   type="text" 
                   value={member.birthDate || ''} 
                   onChange={(e) => handleFieldChange('birthDate', e.target.value)}
                   readOnly={!isEditingAllowed}
                   className={inputBaseClasses}
                   placeholder={isEditingAllowed ? "YYYY" : "N/A"}
                 />
               </div>
               <div className="bg-slate-800/40 rounded-lg p-3 border border-slate-700 transition-colors">
                 <label className="text-xs text-slate-500 block mb-1">Death Year</label>
                 <input 
                   type="text" 
                   value={member.deathDate || ''} 
                   onChange={(e) => handleFieldChange('deathDate', e.target.value)}
                   readOnly={!isEditingAllowed}
                   className={inputBaseClasses}
                   placeholder={isEditingAllowed ? "Living" : "-"}
                 />
               </div>
            </div>

            <div className="bg-slate-800/40 rounded-lg p-3 border border-slate-700 flex flex-col gap-3 transition-colors">
               <div className="flex items-center gap-3 justify-between">
                   <div className="flex items-center gap-3">
                     <div className="p-2 rounded bg-slate-700/50 text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                     </div>
                     <label className="text-xs text-slate-500 font-semibold">SPOUSES / PARTNERS</label>
                   </div>
                   {isEditingAllowed && (
                       <button 
                         onClick={() => setIsSpouseModalOpen(true)}
                         className="text-xs bg-gold-600/20 text-gold-400 hover:bg-gold-600/30 px-2 py-1 rounded border border-gold-600/30 transition-colors"
                       >
                         + Add Spouse
                       </button>
                   )}
               </div>
               
               {/* List of Partners */}
               {member.partners && member.partners.length > 0 ? (
                   <div className="flex flex-wrap gap-2 mb-1 animate-fade-in">
                       {member.partners.map((partner, idx) => (
                           <div key={idx} className="flex items-center gap-2 bg-slate-700/40 rounded-full pl-3 pr-2 py-1 text-sm text-slate-200 border border-slate-600 transition-transform hover:scale-105">
                               <span className="text-red-400">❤️</span>
                               <span className="font-serif">{partner}</span>
                               {isEditingAllowed && (
                                   <button onClick={() => onRemovePartner(partner)} className="p-1 text-slate-500 hover:text-red-400 rounded-full hover:bg-slate-700 transition-colors">
                                       <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                         <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                       </svg>
                                   </button>
                               )}
                           </div>
                       ))}
                   </div>
               ) : (
                  <p className="text-xs text-slate-600 italic px-1">No partners listed.</p>
               )}
            </div>

            <div className="bg-slate-800/40 rounded-lg p-3 border border-slate-700 flex items-center gap-3 transition-colors">
               <div className="p-2 rounded bg-slate-700/50 text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
               </div>
               <div className="flex-1">
                 <label className="text-xs text-slate-500 block">Phone Number</label>
                 <input 
                   type="text" 
                   value={isEditingAllowed ? (member.phoneNumber || '') : formatPhoneNumber(member.phoneNumber)} 
                   onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                   readOnly={!isEditingAllowed}
                   className={inputBaseClasses}
                   placeholder={isEditingAllowed ? "+1 (555) 000-0000" : ""}
                 />
               </div>
            </div>

            <div className="bg-slate-800/40 rounded-lg p-3 border border-slate-700 flex items-center gap-3 transition-colors">
               <div className="p-2 rounded bg-slate-700/50 text-slate-400">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                 </svg>
               </div>
               <div className="flex-1">
                 <label className="text-xs text-slate-500 block">Social Media</label>
                 <input 
                   type="text" 
                   value={member.socialMedia || ''} 
                   onChange={(e) => handleFieldChange('socialMedia', e.target.value)}
                   readOnly={!isEditingAllowed}
                   className={inputBaseClasses}
                   placeholder={isEditingAllowed ? "@username or link" : ""}
                 />
               </div>
            </div>

             <div className="flex justify-between p-3 bg-slate-800/40 rounded-lg border border-slate-800">
               <span className="text-slate-400">Generation</span>
               <span className="text-gold-400 font-bold font-display">Generation {member.generation || '1'}</span>
             </div>
          </div>

          {/* Bio Section */}
          <div className={`mb-8 ${staggerClass(300)} delay-[300ms]`}>
            <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
              <h4 className="text-sm uppercase tracking-widest text-slate-500 font-semibold">Biography</h4>
              {isEditingAllowed && (
                  <button 
                    onClick={handleGenerateBio} 
                    disabled={isBioLoading}
                    className="text-xs text-gold-400 hover:text-gold-300 flex items-center gap-1 transition-colors"
                  >
                    {isBioLoading ? 'Writing...' : 'Generate with AI'}
                    {!isBioLoading && (
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    )}
                  </button>
              )}
            </div>
            <div className="bg-slate-800/40 rounded-lg p-1 border border-slate-700 transition-colors">
               <textarea 
                 value={localBio}
                 onChange={(e) => {
                   setLocalBio(e.target.value);
                   handleFieldChange('bio', e.target.value);
                 }}
                 readOnly={!isEditingAllowed}
                 className={`w-full h-40 bg-transparent p-3 text-slate-300 leading-relaxed font-serif text-lg resize-none ${
                    isEditingAllowed ? 'focus:outline-none' : 'cursor-default'
                 }`}
                 placeholder={isEditingAllowed ? "Write a biography or use AI to generate one..." : "No biography available."}
               />
            </div>
          </div>

          {/* Photo Manager (Only if Admin) */}
          {isEditingAllowed && (
              <div className={`border-t border-slate-700 pt-6 ${staggerClass(400)} delay-[400ms]`}>
                 <h4 className="text-sm uppercase tracking-widest text-slate-500 font-semibold mb-2">Media & Gallery</h4>
                 <PhotoHandler 
                   currentPhoto={member.photoUrl} 
                   onPhotoUpdate={handlePhotoUpdate}
                   personName={member.name}
                 />
              </div>
          )}

        </div>
      </div>

      {/* Spouse Modal */}
      {isSpouseModalOpen && isEditingAllowed && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
           <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-md shadow-2xl transform transition-all scale-100">
               <h3 className="text-xl font-display font-bold text-white mb-4">Add Spouse Link</h3>
               <p className="text-sm text-slate-400 mb-6">
                 Search for an existing family member to link, or enter a new name to create a simple text entry.
               </p>
               
               <div className="relative mb-6">
                 <input 
                   type="text" 
                   value={spouseSearchTerm} 
                   onChange={(e) => setSpouseSearchTerm(e.target.value)}
                   className="w-full bg-slate-800 text-white p-3 pl-10 rounded-lg border border-slate-600 focus:border-gold-500 focus:outline-none"
                   placeholder="Search name..."
                   list="modal-family-list"
                   autoFocus
                 />
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-500 absolute left-3 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                 </svg>
                 <datalist id="modal-family-list">
                     {allMembers.filter(m => m.id !== member.id).map(m => (
                         <option key={m.id} value={m.name} />
                     ))}
                 </datalist>
               </div>

               <div className="flex justify-end gap-3">
                 <button 
                   onClick={() => setIsSpouseModalOpen(false)}
                   className="px-4 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={submitAddSpouse}
                   disabled={!spouseSearchTerm.trim()}
                   className="px-6 py-2 bg-gradient-to-r from-gold-600 to-yellow-600 hover:from-gold-500 hover:to-yellow-500 text-white font-semibold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                 >
                   Link Spouse
                 </button>
               </div>
           </div>
        </div>
      )}
    </>
  );
};

export default InfoCard;