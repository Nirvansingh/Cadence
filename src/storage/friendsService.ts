import { supabase } from './supabaseClient';
import { storage } from './storageAdapter';
import type { FriendProfile, FriendQuest, CheerActivity } from '../types';

export interface FriendsDataResult {
  isAuthenticated: boolean;
  schemaNotReady: boolean;
  friends: FriendProfile[];
  quests: FriendQuest[];
  cheers: CheerActivity[];
  error?: string;
}

function isMissingTableError(err: any): boolean {
  const msg = String(err?.message || '').toLowerCase();
  const code = String(err?.code || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

class FriendsService {
  /**
   * Upserts the signed-in user's public profile & weekly stats to Supabase.
   */
  async ensureMyProfile(userId: string, email?: string): Promise<{ schemaNotReady: boolean }> {
    const localProfile = storage.getProfile();
    const friendCode = storage.getOrCreateFriendCode();
    const stats = storage.getMyWeeklyStats();
    const displayName =
      localProfile.displayName?.trim() ||
      (email ? email.split('@')[0] : 'Cadence Learner');

    const { error } = await supabase.from('user_profiles').upsert(
      {
        user_id: userId,
        friend_code: friendCode,
        display_name: displayName,
        avatar_emoji: '⚡',
        role_title: 'Learner',
        weekly_minutes: stats.weeklyMinutes,
        weekly_habits: stats.weeklyHabits,
        current_streak: stats.streak,
        last_active_at: new Date().toISOString()
      },
      { onConflict: 'user_id' }
    );

    if (error && isMissingTableError(error)) {
      return { schemaNotReady: true };
    }
    return { schemaNotReady: false };
  }

  /**
   * Loads real friends, quests, and cheers.
   * When signed out, returns only the local user + local solo quests (zero mock data).
   */
  async fetchAll(): Promise<FriendsDataResult> {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.user) {
      return {
        isAuthenticated: false,
        schemaNotReady: false,
        friends: storage.getFriends(),
        quests: storage.getFriendQuests(),
        cheers: storage.getCheers()
      };
    }

    const userId = session.user.id;
    const { schemaNotReady } = await this.ensureMyProfile(userId, session.user.email);
    if (schemaNotReady) {
      return {
        isAuthenticated: true,
        schemaNotReady: true,
        friends: storage.getFriends(),
        quests: storage.getFriendQuests(),
        cheers: storage.getCheers()
      };
    }

    // Fetch own profile + friendships + quests + cheers in parallel
    const [myProfileRes, friendshipsRes, questsRes, cheersRes] = await Promise.all([
      supabase.from('user_profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('friendships')
        .select('*')
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
        .eq('status', 'accepted'),
      supabase
        .from('friend_quests')
        .select('*')
        .or(`creator_id.eq.${userId},partner_id.eq.${userId}`)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false }),
      supabase
        .from('friend_cheers')
        .select('*')
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .limit(50)
    ]);

    const firstErr = myProfileRes.error || friendshipsRes.error || questsRes.error || cheersRes.error;
    if (firstErr && isMissingTableError(firstErr)) {
      return {
        isAuthenticated: true,
        schemaNotReady: true,
        friends: storage.getFriends(),
        quests: storage.getFriendQuests(),
        cheers: storage.getCheers()
      };
    }

    const stats = storage.getMyWeeklyStats();
    const myRow = myProfileRes.data;
    const myLocalProfile = storage.getProfile();
    const myEntry: FriendProfile = {
      id: userId,
      friendCode: myRow?.friend_code || storage.getOrCreateFriendCode(),
      displayName: myRow?.display_name || myLocalProfile.displayName || 'You',
      avatarEmoji: myRow?.avatar_emoji || '⚡',
      roleTitle: myRow?.role_title || 'Learner',
      streak: stats.streak,
      weeklyMinutes: stats.weeklyMinutes,
      weeklyHabits: stats.weeklyHabits,
      lastActiveText: stats.lastActiveText,
      isCurrentUser: true,
      cheersReceived: myRow?.cheers_received ?? 0
    };

    // Resolve partner IDs from friendships
    const friendships = friendshipsRes.data || [];
    const partnerIds = Array.from(
      new Set(
        friendships.map(f => (f.requester_id === userId ? f.addressee_id : f.requester_id))
      )
    );

    const profileMap = new Map<string, any>();
    profileMap.set(userId, myRow || {
      user_id: userId,
      display_name: myEntry.displayName,
      avatar_emoji: myEntry.avatarEmoji
    });

    if (partnerIds.length > 0) {
      const { data: partnerProfiles } = await supabase
        .from('user_profiles')
        .select('*')
        .in('user_id', partnerIds);

      (partnerProfiles || []).forEach(p => profileMap.set(p.user_id, p));
    }

    const friendEntries: FriendProfile[] = friendships
      .map(f => {
        const pid = f.requester_id === userId ? f.addressee_id : f.requester_id;
        const p = profileMap.get(pid);
        if (!p) return null;
        return {
          id: pid,
          friendshipId: f.id,
          friendCode: p.friend_code,
          displayName: p.display_name || 'Cadence Learner',
          avatarEmoji: p.avatar_emoji || '⚡',
          roleTitle: p.role_title || 'Learner',
          streak: p.current_streak || 0,
          weeklyMinutes: p.weekly_minutes || 0,
          weeklyHabits: p.weekly_habits || 0,
          lastActiveText: p.last_active_at
            ? `Active ${new Date(p.last_active_at).toLocaleDateString()}`
            : 'Active recently',
          isCurrentUser: false,
          cheersReceived: p.cheers_received || 0
        } as FriendProfile;
      })
      .filter((x): x is FriendProfile => x !== null);

    // Map quests
    const now = Date.now();
    const mappedQuests: FriendQuest[] = (questsRes.data || []).map(q => {
      const otherId = q.creator_id === userId ? q.partner_id : q.creator_id;
      const partner = otherId ? profileMap.get(otherId) : null;
      const endsAt = new Date(q.ends_at).getTime();
      const daysLeft = Math.max(0, Math.ceil((endsAt - now) / (1000 * 60 * 60 * 24)));
      return {
        id: q.id,
        title: q.title,
        description: q.description || '',
        partnerId: otherId || undefined,
        partnerName: partner?.display_name || (otherId ? 'Study Partner' : 'Solo Challenge'),
        partnerAvatar: partner?.avatar_emoji || (otherId ? '🤝' : '🎯'),
        isSolo: !otherId,
        targetMetric: q.target_metric,
        currentProgress: q.current_progress || 0,
        targetGoal: q.target_goal || 1,
        daysLeft,
        rewardXP: q.reward_xp || 100,
        isCompleted: Boolean(q.is_completed)
      };
    });

    // Map cheers
    const mappedCheers: CheerActivity[] = (cheersRes.data || []).map(c => {
      const sender = profileMap.get(c.sender_id);
      const recipient = profileMap.get(c.recipient_id);
      return {
        id: c.id,
        senderName: c.sender_id === userId ? 'You' : (sender?.display_name || 'Friend'),
        senderAvatar: sender?.avatar_emoji || '⚡',
        recipientName: c.recipient_id === userId ? 'You' : (recipient?.display_name || 'Friend'),
        type: c.type,
        message: c.message,
        timestamp: new Date(c.created_at).getTime()
      };
    });

    storage.setFriends(friendEntries);
    storage.setFriendQuests(mappedQuests);
    storage.setCheers(mappedCheers);

    return {
      isAuthenticated: true,
      schemaNotReady: false,
      friends: [myEntry, ...friendEntries],
      quests: mappedQuests,
      cheers: mappedCheers
    };
  }

  async addFriendByCode(rawCode: string): Promise<{ success: boolean; error?: string }> {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { success: false, error: 'Please enter a Friend Code (e.g. CAD-A1B2).' };

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { success: false, error: 'Sign in to add friends by their Friend Code.' };
    }

    const userId = session.user.id;
    const { data: target, error: lookupError } = await supabase
      .from('user_profiles')
      .select('user_id, friend_code, display_name')
      .ilike('friend_code', code)
      .maybeSingle();

    if (lookupError) {
      return {
        success: false,
        error: isMissingTableError(lookupError)
          ? 'Social tables are not installed in Supabase yet. Run migration 002_friends_and_quests.sql.'
          : lookupError.message
      };
    }

    if (!target) {
      return { success: false, error: `No user found with Friend Code "${code}".` };
    }

    if (target.user_id === userId) {
      return { success: false, error: 'You cannot add yourself as a friend.' };
    }

    const { error: insertError } = await supabase.from('friendships').insert({
      requester_id: userId,
      addressee_id: target.user_id,
      status: 'accepted'
    });

    if (insertError) {
      if (insertError.code === '23505') {
        return { success: false, error: `${target.display_name} is already on your friends list.` };
      }
      return { success: false, error: insertError.message };
    }

    return { success: true };
  }

  async removeFriend(friendshipId: string): Promise<{ success: boolean; error?: string }> {
    const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
    if (error) return { success: false, error: error.message };
    return { success: true };
  }

  async createQuest(params: {
    title: string;
    description: string;
    targetMetric: 'minutes' | 'habits';
    targetGoal: number;
    partnerId?: string;
    partnerName?: string;
    partnerAvatar?: string;
  }): Promise<{ success: boolean; error?: string }> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      storage.createLocalQuest(params);
      return { success: true };
    }

    const questId = `quest_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const rewardXP = Math.max(50, Math.round(params.targetGoal * (params.targetMetric === 'minutes' ? 0.5 : 5)));
    const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { error } = await supabase.from('friend_quests').insert({
      id: questId,
      creator_id: session.user.id,
      partner_id: params.partnerId || null,
      title: params.title.trim(),
      description:
        params.description.trim() ||
        (params.targetMetric === 'minutes'
          ? `Log ${params.targetGoal} focus minutes`
          : `Complete ${params.targetGoal} habits`),
      target_metric: params.targetMetric,
      current_progress: 0,
      target_goal: Math.max(1, params.targetGoal),
      reward_xp: rewardXP,
      ends_at: endsAt,
      is_completed: false
    });

    if (error) {
      if (isMissingTableError(error)) {
        storage.createLocalQuest(params);
        return { success: true };
      }
      return { success: false, error: error.message };
    }

    return { success: true };
  }

  async deleteQuest(questId: string): Promise<{ success: boolean; error?: string }> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      storage.deleteLocalQuest(questId);
      return { success: true };
    }

    const { error } = await supabase
      .from('friend_quests')
      .update({ is_deleted: true })
      .eq('id', questId);

    if (error) return { success: false, error: error.message };
    storage.deleteLocalQuest(questId);
    return { success: true };
  }

  async sendCheer(
    recipientId: string,
    recipientName: string,
    type: 'high_five' | 'streak_fire' | 'nudge'
  ): Promise<{ success: boolean; error?: string }> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { success: false, error: 'Sign in to send cheers to friends.' };
    }

    const myName = storage.getProfile().displayName || 'A friend';
    const message =
      type === 'high_five'
        ? `${myName} sent a high-five to ${recipientName}! 🎉`
        : type === 'streak_fire'
          ? `${myName} sent streak encouragement to ${recipientName}! 🔥`
          : `${myName} sent a study nudge to ${recipientName}! 🔔`;

    const { error } = await supabase.from('friend_cheers').insert({
      sender_id: session.user.id,
      recipient_id: recipientId,
      type,
      message
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }
}

export const friendsService = new FriendsService();
