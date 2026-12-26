import { useState } from 'react';
import { MessageSquare, Plus, Calendar, UserPlus } from 'lucide-react';
import { CommunityPost, EspState, MentorProfile } from '../types';
import { formatFcfa, resolvePriceFcfa } from '../utils/currency';

interface CommunityViewProps {
  state: EspState;
  onAddPost: (post: CommunityPost) => void;
  onAddReply: (postId: string, text: string) => void;
  onToggleInterest: (postId: string) => void;
  onBookTutor: (tutor: MentorProfile) => void;
  onOpenTutorStudio: () => void;
}

export function CommunityView({
  state,
  onAddPost,
  onAddReply,
  onToggleInterest,
  onBookTutor,
  onOpenTutorStudio,
}: CommunityViewProps) {
  const [tab, setTab] = useState<'feed' | 'mentors'>('feed');
  const [categoryFilter, setCategoryFilter] = useState<'Tous' | CommunityPost['category']>('Tous');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CommunityPost['category']>('Collaboration');
  const [body, setBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const visiblePosts =
    categoryFilter === 'Tous'
      ? state.communityPosts
      : state.communityPosts.filter((p) => p.category === categoryFilter);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onAddPost({
      id: `post-${Date.now()}`,
      author: state.profile.name,
      role: state.profile.roleLabel,
      category,
      title: title.trim(),
      body: body.trim(),
      createdAt: 'À l’instant',
      replies: [],
      interestedCount: 0,
    });
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Grandir avec les autres · Communauté
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            Apprendre, collaborer et faire émerger des projets
          </h1>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg self-start md:self-auto">
          <button
            type="button"
            onClick={() => setTab('feed')}
            className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'feed'
                ? 'bg-white text-[#14191D] shadow-sm'
                : 'text-[#4D5760] hover:text-[#14191D]'
            }`}
          >
            Échanges & projets
          </button>
          <button
            type="button"
            onClick={() => setTab('mentors')}
            className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'mentors'
                ? 'bg-white text-[#14191D] shadow-sm'
                : 'text-[#4D5760] hover:text-[#14191D]'
            }`}
          >
            Mentorat
          </button>
        </div>
      </div>

      {tab === 'feed' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['Tous', 'Collaboration', 'Ressource', 'Réalisation', 'Discussion'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[#14191D] text-white border-[#14191D]'
                        : 'bg-white text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
                    }`}
                  >
                    {cat}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Partager
            </button>
          </div>

          {composerOpen && (
            <form
              onSubmit={handlePublish}
              className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-medium text-[#14191D]">
                Publier une contribution utile
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Titre clair et concret"
                  className="md:col-span-2 min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CommunityPost['category'])}
                  className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                >
                  <option value="Collaboration">Collaboration</option>
                  <option value="Ressource">Ressource</option>
                  <option value="Réalisation">Réalisation</option>
                  <option value="Discussion">Discussion</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Décrivez votre besoin, votre ressource ou ce que vous avez appris…"
                className="w-full p-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="min-h-[44px] px-4 text-sm text-[#4D5760] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  Publier
                </button>
              </div>
            </form>
          )}

          <div className="space-y-5">
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
              >
                <div>
                  <div className="text-xs text-[#6C757D] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-2">
                    <span className="font-medium text-[#1C5D4E]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#14191D] font-medium">{post.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.role}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.createdAt}</span>
                  </div>
                  <h2 className="font-display text-xl md:text-2xl font-medium text-[#14191D] mb-2">
                    {post.title}
                  </h2>
                  <p className="text-[15px] text-[#4D5760] leading-relaxed">
                    {post.body}
                  </p>
                </div>

                <div className="flex items-center gap-4 pt-3 border-t border-[#E2DFD7]">
                  <button
                    type="button"
                    onClick={() => onToggleInterest(post.id)}
                    className="min-h-[40px] text-xs font-medium text-[#1C5D4E] hover:underline cursor-pointer tabular-nums"
                  >
                    Intéressé ({post.interestedCount})
                  </button>
                  <span className="text-xs text-[#6C757D] inline-flex items-center gap-1 tabular-nums">
                    <MessageSquare className="w-3.5 h-3.5" />
                    {post.replies.length} réponse{post.replies.length > 1 ? 's' : ''}
                  </span>
                </div>

                {post.replies.length > 0 && (
                  <div className="space-y-3 pl-4 border-l border-[#E2DFD7]">
                    {post.replies.map((rep) => (
                      <div key={rep.id} className="text-sm">
                        <div className="text-xs text-[#6C757D] mb-0.5">
                          <span className="font-medium text-[#14191D]">{rep.author}</span> ·{' '}
                          {rep.role} · {rep.createdAt}
                        </div>
                        <p className="text-[#4D5760] leading-relaxed">{rep.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const draft = (replyDrafts[post.id] ?? '').trim();
                    if (!draft) return;
                    onAddReply(post.id, draft);
                    setReplyDrafts((prev) => ({ ...prev, [post.id]: '' }));
                  }}
                  className="flex gap-2 pt-2"
                >
                  <input
                    type="text"
                    value={replyDrafts[post.id] ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Apporter un retour constructif ou proposer de collaborer…"
                    className="flex-1 min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-lg bg-[#EFEDE7] hover:bg-[#E2DFD7] text-sm font-medium text-[#14191D] cursor-pointer whitespace-nowrap"
                  >
                    Répondre
                  </button>
                </form>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'mentors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#4D5760] max-w-2xl leading-relaxed">
              Réservez un créneau avec des formateurs, chercheurs, ingénieurs et bâtisseurs, ou ouvrez votre propre profil d’encadreur.
            </p>
            <button
              type="button"
              onClick={onOpenTutorStudio}
              className="min-h-[44px] px-4 py-2 bg-[#14191D] text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              {state.tutorAccount?.enabled ? 'Mon espace tuteur' : 'Devenir tuteur'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {state.mentors.map((mentor) => (
              <article
                key={mentor.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-medium text-[#14191D]">
                        {mentor.name}
                      </h2>
                      <div className="text-xs text-[#6C757D] mt-0.5">{mentor.role}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-medium text-[#14191D] tabular-nums">
                        {formatFcfa(
                          resolvePriceFcfa(mentor.sessionRateFcfa, mentor.sessionRateEur),
                          { perHour: true },
                        )}
                      </div>
                      {mentor.discoveryFree && (
                        <div className="text-[11px] font-medium text-[#1C5D4E]">
                          1re séance offerte
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-[#4D5760] leading-relaxed">
                    {mentor.approach}
                  </p>
                  <div className="text-xs text-[#6C757D]">
                    Thèmes : <span className="text-[#14191D]">{mentor.focusAreas.join(' · ')}</span>
                  </div>
                  <div className="text-xs text-[#1C5D4E]">
                    Prochains créneaux : {mentor.nextSlots.join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBookTutor(mentor)}
                  className="min-h-[44px] w-full rounded-lg bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Réserver une séance
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
