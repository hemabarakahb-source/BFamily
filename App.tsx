import React, { useState, useMemo } from 'react';
import FamilyTree from './components/FamilyTree';
import InfoCard from './components/InfoCard';
import { INITIAL_FAMILY_DATA } from './constants';
import { FamilyMember } from './types';

const App: React.FC = () => {
  const [treeData, setTreeData] = useState<FamilyMember>(INITIAL_FAMILY_DATA);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [isCardOpen, setIsCardOpen] = useState(false);
  
  // Auth State
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  
  // OTP State
  const [loginStep, setLoginStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumberInput, setPhoneNumberInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [loginError, setLoginError] = useState('');

  // --- Helpers ---

  // Helper to get all members for autocomplete
  const getAllMembers = (node: FamilyMember): FamilyMember[] => {
    let members = [node];
    if (node.children) {
        node.children.forEach(child => {
            members = members.concat(getAllMembers(child));
        });
    }
    return members;
  };
  
  const allMembers = useMemo(() => getAllMembers(treeData), [treeData]);

  const findMemberById = (root: FamilyMember, id: string): FamilyMember | null => {
    if (root.id === id) return root;
    if (root.children) {
      for (const child of root.children) {
        const found = findMemberById(child, id);
        if (found) return found;
      }
    }
    return null;
  };

  const findMemberByName = (root: FamilyMember, name: string): FamilyMember | null => {
    if (root.name.toLowerCase() === name.toLowerCase()) return root;
    if (root.children) {
      for (const child of root.children) {
        const found = findMemberByName(child, name);
        if (found) return found;
      }
    }
    return null;
  };

  // Recursively find and update a member in the tree
  const updateMemberInTree = (root: FamilyMember, id: string, updates: Partial<FamilyMember>): FamilyMember => {
    if (root.id === id) {
      return { ...root, ...updates };
    }
    if (root.children) {
      const updatedChildren = root.children.map((child) => updateMemberInTree(child, id, updates));
      return {
        ...root,
        children: updatedChildren,
      };
    }
    return root;
  };

  // --- Handlers ---

  const handleLoginClick = () => {
    if (isAdmin) {
      setIsAdmin(false);
    } else {
      setIsLoginModalOpen(true);
      // Reset State
      setLoginStep('phone');
      setPhoneNumberInput('');
      setOtpInput('');
      setLoginError('');
      setGeneratedOtp(null);
    }
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    // Remove all non-digit characters to handle spaces, +, -, etc.
    const cleanedInput = phoneNumberInput.replace(/\D/g, '');

    // Robust check: Does the number END with your specific mobile number?
    // This allows:
    // 00201140145164
    // 201140145164
    // 01140145164
    // 1140145164
    if (cleanedInput.endsWith('1140145164')) {
      // Generate random 6-digit OTP
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(code);
      
      // NO ALERT() - We will display it in the UI directly
      setLoginStep('otp');
    } else {
      setLoginError('Phone number not authorized. Please use the registered admin number.');
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput === generatedOtp) {
      setIsAdmin(true);
      setIsLoginModalOpen(false);
    } else {
      setLoginError('Invalid OTP code. Please try again.');
    }
  };

  const handleNodeClick = (member: FamilyMember) => {
    setSelectedMember(member);
    setIsCardOpen(true);
  };

  const handleMemberUpdate = (id: string, updates: Partial<FamilyMember>) => {
    if (!isAdmin) return;
    const newTreeData = updateMemberInTree(treeData, id, updates);
    setTreeData(newTreeData);
    
    // Update Selected Member reference if it's the one being modified
    if (selectedMember && selectedMember.id === id) {
      setSelectedMember({ ...selectedMember, ...updates });
    }
  };

  const handleAddChild = (parentId: string) => {
    if (!isAdmin) return;
    const newMember: FamilyMember = {
      id: Date.now().toString(),
      name: 'New Member',
      arabicName: 'جديد',
      birthDate: new Date().getFullYear().toString(),
      children: []
    };
    
    const addChildRecursively = (node: FamilyMember): FamilyMember => {
      if (node.id === parentId) {
        return {
          ...node,
          children: [...(node.children || []), newMember]
        };
      }
      if (node.children) {
        return {
          ...node,
          children: node.children.map(addChildRecursively)
        };
      }
      return node;
    };

    setTreeData(addChildRecursively(treeData));
  };

  const handleRemoveMember = (memberId: string) => {
    if (!isAdmin) return;
    if (memberId === '1') {
      alert("Cannot remove the root of the family tree.");
      return;
    }

    if (!window.confirm("Are you sure you want to remove this family member? This action cannot be undone.")) {
      return;
    }

    const removeNodeRecursively = (node: FamilyMember): FamilyMember | null => {
      // If this is the node to remove, return null
      if (node.id === memberId) {
        return null;
      }

      // If no children, nothing to process
      if (!node.children || node.children.length === 0) {
        return node;
      }

      // Process children
      const filteredChildren = node.children
        .map(removeNodeRecursively)
        .filter((child): child is FamilyMember => child !== null);

      // Return new node with filtered children
      return {
        ...node,
        children: filteredChildren
      };
    };

    const newTree = removeNodeRecursively(treeData);
    if (newTree) {
      setTreeData(newTree);
      setIsCardOpen(false);
      setSelectedMember(null);
    }
  };

  const handleAddPartner = (memberId: string, partnerName: string) => {
    if (!isAdmin) return;
    const member = findMemberById(treeData, memberId);
    if (!member) return;

    // 1. Add partner to current member
    const currentPartners = member.partners || [];
    if (currentPartners.includes(partnerName)) return; // Already exists

    let newTree = updateMemberInTree(treeData, memberId, {
      partners: [...currentPartners, partnerName]
    });

    // 2. Check if the partner is an existing family member and bi-directionally link
    const partnerNode = findMemberByName(newTree, partnerName);
    if (partnerNode) {
      const partnerPartners = partnerNode.partners || [];
      if (!partnerPartners.includes(member.name)) {
         newTree = updateMemberInTree(newTree, partnerNode.id, {
           partners: [...partnerPartners, member.name]
         });
      }
    }

    setTreeData(newTree);
    
    // Update local selection if needed
    if (selectedMember && selectedMember.id === memberId) {
       setSelectedMember({ ...selectedMember, partners: [...currentPartners, partnerName] });
    }
  };

  const handleRemovePartner = (memberId: string, partnerName: string) => {
    if (!isAdmin) return;
    const member = findMemberById(treeData, memberId);
    if (!member) return;

    const currentPartners = member.partners || [];
    const newPartners = currentPartners.filter(p => p !== partnerName);

    let newTree = updateMemberInTree(treeData, memberId, { partners: newPartners });

    setTreeData(newTree);
    
    if (selectedMember && selectedMember.id === memberId) {
       setSelectedMember({ ...selectedMember, partners: newPartners });
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-950 text-white relative font-sans">
      
      {/* Header/Nav */}
      <header className="absolute top-0 left-0 w-full z-20 p-6 flex justify-between items-center pointer-events-none">
        <div>
          <h1 className="text-4xl font-display font-bold text-gold-500 drop-shadow-md tracking-wider">عائلة محمد أحمد علي</h1>
          <p className="text-slate-400 text-sm font-serif tracking-widest mt-1 uppercase">Mohamed Ahmed Ali Family</p>
        </div>
        <div className="pointer-events-auto">
          <button 
            onClick={handleLoginClick}
            className={`px-4 py-2 rounded-lg border text-sm font-semibold transition-all shadow-lg backdrop-blur-md ${
                isAdmin 
                ? 'bg-red-900/50 border-red-500/50 text-red-200 hover:bg-red-900/80' 
                : 'bg-slate-800/50 border-slate-600 text-slate-300 hover:bg-slate-700/80 hover:text-white'
            }`}
          >
            {isAdmin ? 'Logout' : 'Admin Login'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow w-full h-full relative">
        <FamilyTree data={treeData} onNodeClick={handleNodeClick} />
      </main>

      {/* Info Card Sidebar */}
      {selectedMember && (
        <InfoCard 
          member={selectedMember} 
          allMembers={allMembers}
          isOpen={isCardOpen} 
          onClose={() => setIsCardOpen(false)} 
          onUpdateMember={handleMemberUpdate}
          onAddChild={() => handleAddChild(selectedMember.id)}
          onRemoveMember={() => handleRemoveMember(selectedMember.id)}
          onAddPartner={(partnerName) => handleAddPartner(selectedMember.id, partnerName)}
          onRemovePartner={(partnerName) => handleRemovePartner(selectedMember.id, partnerName)}
          isEditingAllowed={isAdmin}
        />
      )}

      {/* Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
           <div className="bg-slate-900 border border-slate-700 p-8 rounded-2xl w-full max-w-sm shadow-2xl transform transition-all scale-100">
               <h3 className="text-2xl font-display font-bold text-white mb-2 text-center">Admin Access</h3>
               
               {loginStep === 'phone' ? (
                   <form onSubmit={handleSendOtp} className="space-y-4">
                       <p className="text-sm text-slate-400 mb-4 text-center">Enter your authorized phone number to receive a verification code.</p>
                       
                       <input 
                         type="password" 
                         value={phoneNumberInput} 
                         onChange={(e) => setPhoneNumberInput(e.target.value)}
                         className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-600 focus:border-gold-500 focus:outline-none placeholder-slate-500 text-center tracking-wider"
                         placeholder="Enter phone number"
                         autoFocus
                       />
                       
                       {loginError && <p className="text-red-400 text-xs text-center">{loginError}</p>}

                       <button 
                         type="submit"
                         className="w-full py-3 bg-gradient-to-r from-gold-600 to-yellow-600 hover:from-gold-500 hover:to-yellow-500 text-white font-bold rounded-lg shadow-lg transition-all active:scale-95"
                       >
                         Send Verification Code
                       </button>
                   </form>
               ) : (
                   <form onSubmit={handleVerifyOtp} className="space-y-4">
                       
                       {/* SIMULATED SMS NOTIFICATION BOX */}
                       <div className="bg-green-900/20 border border-green-500/50 p-4 rounded-lg mb-2 text-center animate-pulse">
                          <div className="flex items-center justify-center gap-2 mb-1">
                             <span className="text-xl">💬</span>
                             <p className="text-xs text-green-400 uppercase tracking-widest font-bold">New Message</p>
                          </div>
                          <p className="text-slate-300 text-sm mb-1">Your Verification Code is:</p>
                          <p className="text-3xl font-mono font-bold text-white tracking-[0.2em]">{generatedOtp}</p>
                       </div>

                       <p className="text-xs text-slate-500 mb-4 text-center">
                           (Since this is a demo, please enter the code shown above)
                       </p>
                       
                       <input 
                         type="text" 
                         value={otpInput} 
                         onChange={(e) => setOtpInput(e.target.value)}
                         className="w-full bg-slate-800 text-gold-400 text-2xl font-mono p-3 rounded-lg border border-slate-600 focus:border-gold-500 focus:outline-none placeholder-slate-700 text-center tracking-[0.5em]"
                         placeholder="••••••"
                         maxLength={6}
                         autoFocus
                       />
                       
                       {loginError && <p className="text-red-400 text-xs text-center">{loginError}</p>}

                       <button 
                         type="submit"
                         className="w-full py-3 bg-gradient-to-r from-gold-600 to-yellow-600 hover:from-gold-500 hover:to-yellow-500 text-white font-bold rounded-lg shadow-lg transition-all active:scale-95"
                       >
                         Verify & Login
                       </button>

                       <button 
                         type="button"
                         onClick={() => {
                             setLoginStep('phone');
                             setLoginError('');
                         }}
                         className="w-full text-xs text-slate-500 hover:text-gold-400 transition-colors mt-2"
                       >
                         Wrong number? Go back
                       </button>
                   </form>
               )}

               <button 
                 type="button"
                 onClick={() => setIsLoginModalOpen(false)}
                 className="mt-6 w-full text-slate-500 hover:text-white text-sm transition-colors border-t border-slate-800 pt-4"
               >
                 Cancel
               </button>
           </div>
        </div>
      )}

      {/* Instructions / Footer Overlay */}
      <div className="absolute bottom-6 left-6 pointer-events-none z-10 opacity-60">
        <p className="text-xs text-slate-500">
          Click and drag to explore • Scroll to zoom • Click nodes for details
          {!isAdmin && <span className="block text-gold-500/70 mt-1 font-bold">View Only Mode</span>}
        </p>
      </div>

    </div>
  );
};

export default App;