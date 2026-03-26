import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Organization, Project, UserProfile } from '../types';
import { Building2, Globe, Users, Briefcase, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export function OrganizationPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [org, setOrg] = useState<Organization | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;

    const fetchOrg = async () => {
      try {
        const docRef = doc(db, 'organizations', orgId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setOrg({ id: docSnap.id, ...docSnap.data() } as Organization);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `organizations/${orgId}`, auth);
      }
    };

    fetchOrg();

    const projectsQuery = query(
      collection(db, 'projects'),
      where('orgId', '==', orgId)
    );

    const unsubscribeProjects = onSnapshot(projectsQuery, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'projects', auth);
    });

    const membersQuery = query(
      collection(db, 'users'),
      where('orgId', '==', orgId)
    );

    const unsubscribeMembers = onSnapshot(membersQuery, (snapshot) => {
      setMembers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'users', auth);
    });

    return () => {
      unsubscribeProjects();
      unsubscribeMembers();
    };
  }, [orgId]);

  if (loading) return <div className="animate-pulse text-center py-20 font-serif italic">Loading organization...</div>;
  if (!org) return <div className="text-center py-20 font-serif italic">Organization not found.</div>;

  return (
    <div className="space-y-16">
      {/* Org Header */}
      <header className="space-y-8">
        <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
          <div className="flex gap-8 items-start">
            <div className="w-32 h-32 bg-[#141414] rounded-sm flex items-center justify-center text-[#E4E3E0]">
              {org.logoUrl ? (
                <img src={org.logoUrl} alt={org.name} className="w-full h-full object-cover rounded-sm" />
              ) : (
                <Building2 size={48} />
              )}
            </div>
            <div className="space-y-4">
              <h1 className="text-6xl font-serif italic tracking-tighter">{org.name}</h1>
              <div className="flex flex-wrap gap-6 text-xs font-mono uppercase tracking-widest text-[#141414]/40">
                {org.website && (
                  <a href={org.website} target="_blank" className="flex items-center gap-2 hover:text-[#141414]">
                    <Globe size={14} /> {org.website.replace('https://', '')}
                  </a>
                )}
                <div className="flex items-center gap-2">
                  <Users size={14} /> {members.length} Members
                </div>
                <div className="flex items-center gap-2">
                  <Briefcase size={14} /> {projects.length} Projects
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="max-w-3xl text-xl text-[#141414]/60 leading-relaxed font-serif italic">
          {org.description || "A verified organization on Knowvia Identity Hub."}
        </p>
      </header>

      <div className="grid lg:grid-cols-2 gap-16">
        {/* Projects */}
        <section className="space-y-8">
          <h2 className="text-3xl font-serif italic border-b border-[#141414]/10 pb-4">Active Projects</h2>
          <div className="grid gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/project/${project.id}`}
                className="group p-8 border border-[#141414]/10 hover:bg-[#141414] hover:text-[#E4E3E0] transition-all"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-100">{project.status}</span>
                  </div>
                  <h3 className="text-2xl font-serif italic">{project.title}</h3>
                  <p className="text-sm opacity-60 line-clamp-2 leading-relaxed">{project.description}</p>
                  <div className="flex -space-x-2 pt-2">
                    {project.team.slice(0, 5).map((uid, i) => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-[#E4E3E0] bg-[#141414]/10 overflow-hidden">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`} alt="Team member" />
                      </div>
                    ))}
                    {project.team.length > 5 && (
                      <div className="w-8 h-8 rounded-full border-2 border-[#E4E3E0] bg-[#141414] flex items-center justify-center text-[10px] text-[#E4E3E0]">
                        +{project.team.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Members */}
        <section className="space-y-8">
          <h2 className="text-3xl font-serif italic border-b border-[#141414]/10 pb-4">Our People</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {members.map((member) => (
              <Link
                key={member.uid}
                to={`/profile/${member.uid}`}
                className="flex items-center gap-4 p-4 border border-[#141414]/5 hover:border-[#141414]/20 transition-all bg-white/50"
              >
                <img
                  src={member.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.uid}`}
                  alt={member.displayName}
                  className="w-12 h-12 rounded-sm object-cover"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-medium leading-none">{member.displayName}</h4>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">{member.role || 'Member'}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
