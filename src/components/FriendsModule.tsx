import React, { useState, useEffect, useCallback } from 'react';
import type { FriendProfile, FriendQuest, CheerActivity } from '../types';
import { friendsService } from '../storage/friendsService';
import { playClickSound, playSuccessChime } from '../utils/sound';
import confetti from 'canvas-confetti';
import {
  UserPlus,
  Flame,
  Award,
  Copy,
  Check,
  Bell,
  Sparkles,
  TrendingUp,
  Plus,
  Trash2,
  RefreshCw,
  AlertCircle,
  X
} from 'lucide-react';

interface FriendsModuleProps {
  soundEnabled: boolean;
  onOpenStreakStudio: () => void;
}

export const FriendsModule: React.FC<FriendsModuleProps> = ({
  soundEnabled,
  onOpenStreakStudio
}) => {
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [quests, setQuests] = useState<FriendQuest[]>([]);
  const [cheers, setCheers] = useState<CheerActivity[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [schemaNotReady, setSchemaNotReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'leaderboard' | 'quests' | 'activity'>('leaderboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isQuestModalOpen, setIsQuestModalOpen] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Create Quest form state
  const [questTitle, setQuestTitle] = useState('');
  const [questMetric, setQuestMetric] = useState<'minutes' | 'habits'>('minutes');
  const [questGoal, setQuestGoal] = useState('180');
  const [questPartnerId, setQuestPartnerId] = useState<string>('');
  const [questError, setQuestError] = useState<string | null>(null);

  const loadSocialData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const res = await friendsService.fetchAll();
    setIsAuthenticated(res.isAuthenticated);
    setSchemaNotReady(res.schemaNotReady);
    setFriends(res.friends);
    setQuests(res.quests);
    setCheers(res.cheers);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    friendsService.fetchAll().then(res => {
      if (!active) return;
      setIsAuthenticated(res.isAuthenticated);
      setSchemaNotReady(res.schemaNotReady);
      setFriends(res.friends);
      setQuests(res.quests);
      setCheers(res.cheers);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const myProfile = friends.find(f => f.isCurrentUser) || friends[0];
  const connectedFriends = friends.filter(f => !f.isCurrentUser);
  const sortedLeaderboard = [...friends].sort((a, b) => b.weeklyMinutes - a.weeklyMinutes);

  const handleCopyCode = () => {
    if (myProfile?.friendCode) {
      navigator.clipboard.writeText(myProfile.friendCode);
      setCopiedCode(true);
      playClickSound(soundEnabled);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendCodeInput.trim()) return;

    const res = await friendsService.addFriendByCode(friendCodeInput);
    if (res.success) {
      playSuccessChime(soundEnabled);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#10b981', '#f59e0b']
      });
      setFriendCodeInput('');
      setIsAddModalOpen(false);
      setAddError(null);
      await loadSocialData();
    } else {
      playClickSound(soundEnabled);
      setAddError(res.error || 'Could not add friend.');
    }
  };

  const handleRemoveFriend = async (friendshipId?: string) => {
    if (!friendshipId) return;
    const res = await friendsService.removeFriend(friendshipId);
    if (res.success) {
      playClickSound(soundEnabled);
      await loadSocialData();
      showNotice('Friend removed.');
    }
  };

  const handleCreateQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const goalNum = parseInt(questGoal, 10);
    if (!questTitle.trim()) {
      setQuestError('Enter a quest title.');
      return;
    }
    if (!Number.isFinite(goalNum) || goalNum <= 0) {
      setQuestError('Goal must be a positive number.');
      return;
    }

    const partner = connectedFriends.find(f => f.id === questPartnerId);
    const res = await friendsService.createQuest({
      title: questTitle,
      description: '',
      targetMetric: questMetric,
      targetGoal: goalNum,
      partnerId: partner?.id,
      partnerName: partner?.displayName,
      partnerAvatar: partner?.avatarEmoji
    });

    if (res.success) {
      playSuccessChime(soundEnabled);
      setQuestTitle('');
      setQuestGoal('180');
      setQuestPartnerId('');
      setQuestError(null);
      setIsQuestModalOpen(false);
      await loadSocialData();
    } else {
      setQuestError(res.error || 'Failed to create quest.');
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    const res = await friendsService.deleteQuest(questId);
    if (res.success) {
      playClickSound(soundEnabled);
      await loadSocialData();
    }
  };

  const handleSendCheer = async (
    friendId: string,
    friendName: string,
    type: 'high_five' | 'streak_fire' | 'nudge'
  ) => {
    const res = await friendsService.sendCheer(friendId, friendName, type);
    if (res.success) {
      playSuccessChime(soundEnabled);
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#ec4899', '#8b5cf6']
      });
      await loadSocialData();
      showNotice(`Sent to ${friendName}!`);
    } else {
      showNotice(res.error || 'Failed to send cheer.');
    }
  };

  return (
    <div className="animate-quiet module-container">
      {/* Status Banner for Guest Mode or Missing Migration */}
      {!isAuthenticated && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '12px 16px',
          marginBottom: '18px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'rgba(56, 189, 248, 0.08)',
          border: '1px solid var(--sky-border)',
          fontSize: '12.5px',
          color: 'var(--text-main)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={15} color="var(--sky)" />
            <span>
              You are in <strong>Guest Mode</strong>. Solo quests track locally; sign in via Cloud Sync to connect with friends by Friend Code.
            </span>
          </div>
        </div>
      )}

      {isAuthenticated && schemaNotReady && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 16px',
          marginBottom: '18px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid var(--amber-border)',
          fontSize: '12.5px',
          color: 'var(--amber)'
        }}>
          <AlertCircle size={15} />
          <span>
            Social tables are not yet applied to Supabase. Run <code className="mono">supabase/migrations/20261126_002_friends_and_quests.sql</code> in the Supabase SQL Editor to enable multi-user friends & co-op quests.
          </span>
        </div>
      )}

      {actionNotice && (
        <div style={{
          padding: '9px 14px',
          marginBottom: '14px',
          borderRadius: 'var(--radius-xs)',
          backgroundColor: 'var(--emerald-subtle)',
          border: '1px solid var(--emerald-border)',
          color: 'var(--emerald)',
          fontSize: '12px'
        }}>
          {actionNotice}
        </div>
      )}

      {/* Header Banner: Social Profile & Friend Code */}
      <div className="panel-interactive" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '24px 28px',
        backgroundColor: 'var(--bg-surface)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-hairline)',
        marginBottom: '26px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: 'rgba(56, 189, 248, 0.12)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px'
          }}>
            {myProfile?.avatarEmoji || '⚡'}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                {myProfile?.displayName || 'You'}
              </h2>
              <button
                onClick={onOpenStreakStudio}
                title="View Streak Studio"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--amber-subtle)',
                  color: 'var(--amber)',
                  border: '1px solid var(--amber-border)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }} className="mono"
              >
                <Flame size={12} fill="var(--amber)" />
                <span>{myProfile?.streak || 0}d</span>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Friend Code:
              </span>
              <button
                onClick={handleCopyCode}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                  color: 'var(--text-pure)',
                  fontSize: '11px',
                  cursor: 'pointer'
                }} className="mono"
              >
                <span>{myProfile?.friendCode || '—'}</span>
                {copiedCode ? <Check size={11} color="var(--emerald)" /> : <Copy size={11} />}
              </button>
            </div>
          </div>
        </div>

        {/* Action CTAs */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => loadSocialData(true)}
            title="Refresh"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '9px 11px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={() => setIsQuestModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 15px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-pure)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Plus size={15} />
            <span>New Quest</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            disabled={!isAuthenticated || schemaNotReady}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: isAuthenticated && !schemaNotReady ? 'var(--sky)' : 'var(--bg-subtle)',
              color: isAuthenticated && !schemaNotReady ? '#090b10' : 'var(--text-muted)',
              fontSize: '13px',
              fontWeight: 600,
              border: 'none',
              cursor: isAuthenticated && !schemaNotReady ? 'pointer' : 'not-allowed',
              transition: 'var(--transition-fast)'
            }}
          >
            <UserPlus size={15} strokeWidth={2.5} />
            <span>Add Friend</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '22px', flexWrap: 'wrap' }}>
        {[
          { id: 'leaderboard', label: 'Weekly League', icon: <Award size={14} /> },
          { id: 'quests', label: 'Quests', icon: <Sparkles size={14} />, badge: quests.filter(q => !q.isCompleted).length },
          { id: 'activity', label: 'High-Fives & Activity', icon: <Bell size={14} />, badge: cheers.length }
        ].map(tab => {
          const isSel = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '12.5px',
                fontWeight: isSel ? 600 : 500,
                backgroundColor: isSel ? 'var(--bg-subtle)' : 'transparent',
                color: isSel ? 'var(--text-pure)' : 'var(--text-muted)',
                border: '1px solid',
                borderColor: isSel ? 'var(--border-subtle)' : 'transparent',
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {Boolean(tab.badge) && (
                <span style={{
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--sky-subtle)',
                  color: 'var(--sky)',
                  fontSize: '10px',
                  fontWeight: 700
                }} className="mono">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* View 1: Weekly Leaderboard */}
      {activeTab === 'leaderboard' && (
        <div className="panel-card" style={{ padding: '20px 24px', backgroundColor: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-pure)' }}>
                Weekly Study Standings
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Ranked by real focus minutes logged this week
              </p>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11px',
              color: 'var(--text-muted)',
              fontFamily: 'JetBrains Mono'
            }}>
              <TrendingUp size={12} />
              Live Standings
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sortedLeaderboard.map((friend, idx) => {
              const rank = idx + 1;
              const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

              return (
                <div
                  key={friend.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: friend.isCurrentUser ? 'rgba(56, 189, 248, 0.05)' : 'var(--bg-card)',
                    border: friend.isCurrentUser ? '1px solid var(--sky-border)' : '1px solid var(--border-hairline)',
                    transition: 'var(--transition-fast)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{
                      width: '28px',
                      fontSize: rank <= 3 ? '16px' : '12px',
                      fontWeight: 700,
                      color: rank <= 3 ? 'inherit' : 'var(--text-muted)',
                      textAlign: 'center'
                    }} className="mono">
                      {medal}
                    </span>

                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--bg-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      border: '1px solid var(--border-hairline)'
                    }}>
                      {friend.avatarEmoji}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          fontSize: '13.5px',
                          fontWeight: 600,
                          color: friend.isCurrentUser ? 'var(--sky)' : 'var(--text-pure)'
                        }}>
                          {friend.displayName}
                        </span>
                        {friend.isCurrentUser && (
                          <span style={{
                            fontSize: '9.5px',
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--sky-subtle)',
                            color: 'var(--sky)'
                          }}>
                            YOU
                          </span>
                        )}
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '10.5px',
                          color: 'var(--amber)',
                          fontWeight: 700
                        }} className="mono">
                          <Flame size={11} fill="var(--amber)" />
                          {friend.streak}d
                        </span>
                      </div>

                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {friend.roleTitle} • {friend.lastActiveText}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-pure)' }} className="mono">
                        {friend.weeklyMinutes} min
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {friend.weeklyHabits} habits done
                      </div>
                    </div>

                    {!friend.isCurrentUser && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleSendCheer(friend.id, friend.displayName, 'high_five')}
                          title="Send High-Five"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-hairline)',
                            color: 'var(--text-secondary)',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <span>🎉 High Five</span>
                        </button>

                        <button
                          onClick={() => handleSendCheer(friend.id, friend.displayName, 'nudge')}
                          title="Send Study Reminder"
                          style={{
                            padding: '6px 8px',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-hairline)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer'
                          }}
                        >
                          <Bell size={12} />
                        </button>

                        <button
                          onClick={() => handleRemoveFriend(friend.friendshipId)}
                          title="Remove Friend"
                          style={{
                            padding: '6px 8px',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-hairline)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {connectedFriends.length === 0 && (
              <div style={{
                marginTop: '8px',
                padding: '16px',
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed var(--border-hairline)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '12.5px'
              }}>
                No friends connected yet. Share your Friend Code (<span className="mono">{myProfile?.friendCode}</span>) or click <strong>Add Friend</strong> when signed in.
              </div>
            )}
          </div>
        </div>
      )}

      {/* View 2: Quests */}
      {activeTab === 'quests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {quests.length === 0 ? (
            <div className="panel-card" style={{
              padding: '36px 24px',
              backgroundColor: 'var(--bg-surface)',
              textAlign: 'center'
            }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                No active quests yet. Create a solo or co-op weekly goal for focus minutes or habit completions.
              </p>
              <button
                onClick={() => setIsQuestModalOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 18px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--emerald)',
                  color: '#090b10',
                  fontSize: '13px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Plus size={15} />
                <span>Create First Quest</span>
              </button>
            </div>
          ) : (
            quests.map(quest => {
              const pct = Math.min(100, Math.round((quest.currentProgress / quest.targetGoal) * 100));

              return (
                <div
                  key={quest.id}
                  className="panel-card"
                  style={{
                    padding: '22px 24px',
                    backgroundColor: quest.isCompleted ? 'rgba(16, 185, 129, 0.04)' : 'var(--bg-surface)',
                    borderColor: quest.isCompleted ? 'var(--emerald-border)' : 'var(--border-hairline)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        border: '1px solid rgba(99, 102, 241, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px'
                      }}>
                        {quest.partnerAvatar}
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                            {quest.title}
                          </h4>
                          {quest.isCompleted && (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-pill)',
                              backgroundColor: 'var(--emerald-subtle)',
                              color: 'var(--emerald)',
                              fontSize: '11px',
                              fontWeight: 700
                            }}>
                              <Check size={11} strokeWidth={2.5} />
                              COMPLETED
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {quest.description}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        color: 'var(--amber)',
                        border: '1px solid rgba(245, 158, 11, 0.25)',
                        fontSize: '11px',
                        fontWeight: 700
                      }} className="mono">
                        +{quest.rewardXP} XP
                      </div>

                      <button
                        onClick={() => handleDeleteQuest(quest.id)}
                        title="Delete Quest"
                        style={{
                          padding: '5px',
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Progress ({quest.currentProgress} / {quest.targetGoal} {quest.targetMetric})
                      </span>
                      <span style={{ color: 'var(--text-pure)', fontWeight: 600 }} className="mono">
                        {pct}%
                      </span>
                    </div>

                    <div style={{
                      height: '8px',
                      backgroundColor: 'var(--bg-app)',
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${pct}%`,
                        height: '100%',
                        backgroundColor: quest.isCompleted ? 'var(--emerald)' : 'var(--sky)',
                        borderRadius: '4px',
                        transition: 'width 0.4s ease'
                      }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                      <span>{quest.isSolo ? 'Solo Quest' : `Partner: ${quest.partnerName}`}</span>
                      <span>{quest.daysLeft} days remaining</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* View 3: Activity & High-Fives Feed */}
      {activeTab === 'activity' && (
        <div className="panel-card" style={{ padding: '22px 24px', backgroundColor: 'var(--bg-surface)' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-pure)', marginBottom: '16px' }}>
            Community Feed & High-Fives
          </h3>

          {cheers.length === 0 ? (
            <div style={{
              padding: '28px 16px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '12.5px',
              border: '1px dashed var(--border-hairline)',
              borderRadius: 'var(--radius-sm)'
            }}>
              No cheers or nudges yet. Connect with a friend and send a High-Five from the Weekly League tab!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {cheers.map(cheer => (
                <div
                  key={cheer.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-hairline)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--bg-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px'
                    }}>
                      {cheer.senderAvatar}
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: 'var(--text-pure)' }}>
                        {cheer.message}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {new Date(cheer.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Friend Modal */}
      {isAddModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }} onClick={() => setIsAddModalOpen(false)}>
          <div
            className="animate-pop"
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '24px'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                Add a Study Buddy
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.4 }}>
              Enter your friend&apos;s exact <strong>Friend Code</strong> (e.g. <span className="mono">CAD-A1B2</span>) to connect via Supabase.
            </p>

            <form onSubmit={handleAddFriend}>
              <input
                type="text"
                placeholder="e.g. CAD-A1B2"
                value={friendCodeInput}
                onChange={e => {
                  setFriendCodeInput(e.target.value);
                  setAddError(null);
                }}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  marginBottom: '10px'
                }}
                autoFocus
              />

              {addError && (
                <div style={{ fontSize: '11.5px', color: 'var(--rose)', marginBottom: '10px' }}>
                  {addError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--sky)',
                    color: '#090b10',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Connect Friend
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Quest Modal */}
      {isQuestModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }} onClick={() => setIsQuestModalOpen(false)}>
          <div
            className="animate-pop"
            style={{
              width: '100%',
              maxWidth: '440px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '24px'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                Create a Weekly Quest
              </h3>
              <button
                onClick={() => setIsQuestModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateQuest} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Quest Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. 3 Hours of Deep Work"
                  value={questTitle}
                  onChange={e => { setQuestTitle(e.target.value); setQuestError(null); }}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '13px',
                    color: 'var(--text-primary)'
                  }}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Metric
                  </label>
                  <select
                    value={questMetric}
                    onChange={e => {
                      const val = e.target.value as 'minutes' | 'habits';
                      setQuestMetric(val);
                      setQuestGoal(val === 'minutes' ? '180' : '14');
                    }}
                    style={{
                      width: '100%',
                      padding: '9px 10px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '13px',
                      color: 'var(--text-primary)'
                    }}
                  >
                    <option value="minutes">Focus Minutes</option>
                    <option value="habits">Habits Completed</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Target Goal
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={questGoal}
                    onChange={e => { setQuestGoal(e.target.value); setQuestError(null); }}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '13px',
                      color: 'var(--text-primary)'
                    }}
                  />
                </div>
              </div>

              {connectedFriends.length > 0 && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Co-op Partner (Optional)
                  </label>
                  <select
                    value={questPartnerId}
                    onChange={e => setQuestPartnerId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 10px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '13px',
                      color: 'var(--text-primary)'
                    }}
                  >
                    <option value="">Solo Quest</option>
                    {connectedFriends.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.displayName} ({f.friendCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {questError && (
                <div style={{ fontSize: '11.5px', color: 'var(--rose)' }}>
                  {questError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setIsQuestModalOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--emerald)',
                    color: '#090b10',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Create Quest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
