import { 
  users, members, events, services, donations, ministries, ministryMembers, meetings, attendance, welfareCases, evangelismRecords,
  notificationTemplates, notificationLog, bankAccounts,
  type User, type InsertUser, type Member, type InsertMember, type Event, type InsertEvent,
  type Service, type InsertService, type Donation, type InsertDonation,
  type Ministry, type InsertMinistry, type MinistryMember, type InsertMinistryMember,
  type Meeting, type InsertMeeting, type Attendance, type InsertAttendance,
  type WelfareCase, type InsertWelfareCase, type EvangelismRecord, type InsertEvangelismRecord,
  type NotificationTemplate, type InsertNotificationTemplate,
  type NotificationLog, type InsertNotificationLog,
  type BankAccount, type InsertBankAccount,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, ilike } from "drizzle-orm";
import connectPg from "connect-pg-simple";
import session from "express-session";
import { pool } from "./db";

export const sessionStore = pool
  ? new (connectPg(session))({
      pool,
      createTableIfMissing: true,
    })
  : undefined;

export interface IStorage {
  // Auth & Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  sessionStore?: session.Store;

  // Members
  getMembers(params?: { search?: string, status?: string }): Promise<Member[]>;
  getMember(id: number): Promise<Member | undefined>;
  createMember(member: InsertMember): Promise<Member>;
  updateMember(id: number, member: Partial<InsertMember>): Promise<Member>;
  deleteMember(id: number): Promise<void>;

  // Events
  getEvents(params?: { start?: Date, end?: Date }): Promise<Event[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event>;
  deleteEvent(id: number): Promise<void>;

  // Services
  getServices(): Promise<Service[]>;
  createService(service: InsertService): Promise<Service>;

  // Donations
  getDonations(): Promise<Donation[]>;
  createDonation(donation: InsertDonation): Promise<Donation>;
  getDonationsTotal(period: 'month' | 'year'): Promise<number>;

  // Ministries
  getMinistries(): Promise<Ministry[]>;
  getMinistry(id: number): Promise<Ministry | undefined>;
  createMinistry(ministry: InsertMinistry): Promise<Ministry>;
  getMinistryMembers(ministryId: number): Promise<(MinistryMember & { member: Member })[]>;
  addMinistryMember(data: InsertMinistryMember): Promise<MinistryMember>;

  // Meetings
  getMeetings(ministryId?: number): Promise<Meeting[]>;
  getMeeting(id: number): Promise<Meeting | undefined>;
  createMeeting(data: InsertMeeting): Promise<Meeting>;
  deleteMeeting(id: number): Promise<void>;

  // Attendance
  getAttendance(eventId?: number, meetingId?: number): Promise<(Attendance & { member: Member })[]>;
  recordAttendance(data: InsertAttendance): Promise<Attendance>;
  getAttendanceStats(eventId?: number, meetingId?: number): Promise<{ present: number; absent: number; late: number; excused: number; total: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number }>;
  // Event Attendance
  recordEventAttendance(data: { eventId: number; presentCount: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number; notes?: string }): Promise<any>;
  getEventAttendanceStats(eventId: number): Promise<{ eventId: number; totalPresent: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number }>;

  // Welfare
  getWelfareCases(): Promise<WelfareCase[]>;
  createWelfareCase(data: InsertWelfareCase): Promise<WelfareCase>;
  updateWelfareCase(id: number, data: Partial<InsertWelfareCase>): Promise<WelfareCase>;

  // Evangelism
  getEvangelismRecords(): Promise<EvangelismRecord[]>;
  createEvangelismRecord(data: InsertEvangelismRecord): Promise<EvangelismRecord>;
  updateEvangelismRecord(id: number, data: Partial<InsertEvangelismRecord>): Promise<EvangelismRecord>;

  // Stats
  getDashboardStats(): Promise<{
    memberCount: number;
    attendanceTrend: number;
    donationsThisMonth: number;
    upcomingEvents: number;
    newConverts: number;
  }>;

  // Analytics
  getAnalytics(): Promise<{
    members: { total: number; active: number; inactive: number };
    donations: { total: number; count: number; average: number; monthly: { month: string; total: number; count: number }[] };
    events: { monthly: { month: string; count: number }[] };
    membersGrowth: { month: string; count: number }[];
    attendance: {
      monthly: { month: string; count: number }[];
      byMinistry: { ministryId: number; count: number }[];
    };
    demographics: {
      gender: { gender: string; count: number }[];
      ageGroup: { ageGroup: string; count: number }[];
      monthlyGender: { month: string; gender: string; count: number }[];
    };
  }>;

  // Notification Templates
  getNotificationTemplates(): Promise<NotificationTemplate[]>;
  createNotificationTemplate(data: InsertNotificationTemplate): Promise<NotificationTemplate>;
  updateNotificationTemplate(id: number, data: Partial<InsertNotificationTemplate>): Promise<NotificationTemplate>;
  deleteNotificationTemplate(id: number): Promise<void>;

  // Notification Log
  getNotificationLog(): Promise<NotificationLog[]>;
  createNotificationLog(data: InsertNotificationLog): Promise<NotificationLog>;

  // Bank Accounts
  getBankAccounts(): Promise<BankAccount[]>;
  createBankAccount(data: InsertBankAccount): Promise<BankAccount>;
  updateBankAccount(id: number, data: Partial<InsertBankAccount>): Promise<BankAccount>;
  deleteBankAccount(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  sessionStore?: session.Store;

  constructor() {
    this.sessionStore = sessionStore || new session.MemoryStore();
  }

  // Auth
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Members
  async getMembers(params?: { search?: string, status?: string }): Promise<Member[]> {
    let query = db.select().from(members);
    const conditions = [];
    
    if (params?.search) {
      conditions.push(
        sql`(${members.firstName} || ' ' || ${members.lastName}) ILIKE ${`%${params.search}%`}`
      );
    }
    
    if (params?.status) {
      conditions.push(eq(members.status, params.status as any));
    }
    
    if (conditions.length > 0) {
      return await query.where(and(...conditions));
    }
    
    return await query.orderBy(desc(members.createdAt));
  }

  async getMember(id: number): Promise<Member | undefined> {
    const [member] = await db.select().from(members).where(eq(members.id, id));
    return member;
  }

  async createMember(insertMember: InsertMember): Promise<Member> {
    const [member] = await db.insert(members).values(insertMember).returning();
    return member;
  }

  async updateMember(id: number, update: Partial<InsertMember>): Promise<Member> {
    const [member] = await db.update(members).set(update).where(eq(members.id, id)).returning();
    return member;
  }

  async deleteMember(id: number): Promise<void> {
    await db.delete(members).where(eq(members.id, id));
  }

  // Events
  async getEvents(params?: { start?: Date, end?: Date }): Promise<Event[]> {
    return await db.select().from(events).orderBy(events.startTime);
  }

  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(insertEvent).returning();
    return event;
  }

  async updateEvent(id: number, update: Partial<InsertEvent>): Promise<Event> {
    const [event] = await db.update(events).set(update).where(eq(events.id, id)).returning();
    return event;
  }

  async deleteEvent(id: number): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  // Services
  async getServices(): Promise<Service[]> {
    return await db.select().from(services).orderBy(desc(services.date));
  }

  async createService(insertService: InsertService): Promise<Service> {
    const [service] = await db.insert(services).values(insertService).returning();
    return service;
  }

  // Donations
  async getDonations(): Promise<Donation[]> {
    return await db.select().from(donations).orderBy(desc(donations.date));
  }

  async createDonation(insertDonation: InsertDonation): Promise<Donation> {
    const [donation] = await db.insert(donations).values(insertDonation).returning();
    return donation;
  }

  async getDonationsTotal(period: 'month' | 'year'): Promise<number> {
    // Simplified for now - usually needs more complex date filtering
    const result = await db.select({ 
      total: sql<number>`sum(${donations.amount})` 
    }).from(donations);
    return result[0]?.total || 0;
  }

  // Ministries
  async getMinistries(): Promise<Ministry[]> {
    return await db.select().from(ministries);
  }

  async getMinistry(id: number): Promise<Ministry | undefined> {
    const [ministry] = await db.select().from(ministries).where(eq(ministries.id, id));
    return ministry;
  }

  async createMinistry(insertMinistry: InsertMinistry): Promise<Ministry> {
    const [ministry] = await db.insert(ministries).values(insertMinistry).returning();
    return ministry;
  }

  async getMinistryMembers(ministryId: number): Promise<(MinistryMember & { member: Member })[]> {
    return await db.select({
      id: ministryMembers.id,
      ministryId: ministryMembers.ministryId,
      memberId: ministryMembers.memberId,
      role: ministryMembers.role,
      joinedDate: ministryMembers.joinedDate,
      member: members
    })
    .from(ministryMembers)
    .innerJoin(members, eq(ministryMembers.memberId, members.id))
    .where(eq(ministryMembers.ministryId, ministryId));
  }

  async addMinistryMember(data: InsertMinistryMember): Promise<MinistryMember> {
    const [mm] = await db.insert(ministryMembers).values(data).returning();
    return mm;
  }

  // Meetings
  async getMeetings(ministryId?: number): Promise<Meeting[]> {
    let query = db.select().from(meetings);
    if (ministryId) {
      query = query.where(eq(meetings.ministryId, ministryId));
    }
    return await query.orderBy(desc(meetings.date));
  }

  async getMeeting(id: number): Promise<Meeting | undefined> {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    return meeting;
  }

  async createMeeting(data: InsertMeeting): Promise<Meeting> {
    const [meeting] = await db.insert(meetings).values(data).returning();
    return meeting;
  }

  async deleteMeeting(id: number): Promise<void> {
    await db.delete(meetings).where(eq(meetings.id, id));
  }

  // Attendance
  async getAttendance(eventId?: number, meetingId?: number): Promise<(Attendance & { member: Member })[]> {
    let query = db.select({
      id: attendance.id,
      eventId: attendance.eventId,
      meetingId: attendance.meetingId,
      memberId: attendance.memberId,
      status: attendance.status,
      notes: attendance.notes,
      recordedAt: attendance.recordedAt,
      member: members,
    }).from(attendance).innerJoin(members, eq(attendance.memberId, members.id));

    if (eventId) {
      query = query.where(eq(attendance.eventId, eventId));
    } else if (meetingId) {
      query = query.where(eq(attendance.meetingId, meetingId));
    }

    return await query.orderBy(members.lastName);
  }

  async recordAttendance(data: InsertAttendance): Promise<Attendance> {
    const [record] = await db.insert(attendance).values(data).returning();
    return record;
  }

  async getAttendanceStats(eventId?: number, meetingId?: number): Promise<{ present: number; absent: number; late: number; excused: number; total: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number }> {
    const stats = await db.select({
      status: attendance.status,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(eventId ? eq(attendance.eventId, eventId) : eq(attendance.meetingId, meetingId!))
    .groupBy(attendance.status);

    let present = 0, absent = 0, late = 0, excused = 0;
    for (const s of stats) {
      if (s.status === 'present') present = Number(s.count);
      else if (s.status === 'absent') absent = Number(s.count);
      else if (s.status === 'late') late = Number(s.count);
      else if (s.status === 'excused') excused = Number(s.count);
    }

    // Get demographic breakdown
    const genderStats = await db.select({
      gender: attendance.gender,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(eventId ? eq(attendance.eventId, eventId) : eq(attendance.meetingId, meetingId!))
    .groupBy(attendance.gender);

    const ageStats = await db.select({
      ageGroup: attendance.ageGroup,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(eventId ? eq(attendance.eventId, eventId) : eq(attendance.meetingId, meetingId!))
    .groupBy(attendance.ageGroup);

    let maleCount = 0, femaleCount = 0, adultCount = 0, youthCount = 0;
    for (const g of genderStats) {
      if (g.gender === 'male') maleCount = Number(g.count);
      else if (g.gender === 'female') femaleCount = Number(g.count);
    }
    for (const a of ageStats) {
      if (a.ageGroup === 'adult') adultCount = Number(a.count);
      else if (a.ageGroup === 'youth') youthCount = Number(a.count);
    }

    return { present, absent, late, excused, total: present + absent + late + excused, maleCount, femaleCount, adultCount, youthCount };
  }

  // Event Attendance
  async recordEventAttendance(data: { eventId: number; presentCount: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number; notes?: string }): Promise<any> {
    // For events, we'll store a simple record in attendance table or could create a separate event_attendance table
    // For simplicity, we'll create attendance records with a special "event" type or store in existing table
    // Since events don't have member-level tracking originally, we'll create a single record representing the event
    const [record] = await db.insert(attendance).values({
      eventId: data.eventId,
      memberId: 0, // Special value to indicate event-level attendance (not tied to a member)
      status: 'present',
      notes: data.notes || `Event attendance: ${data.presentCount} present`,
    }).returning();
    return record;
  }

  async getEventAttendanceStats(eventId: number): Promise<{ eventId: number; totalPresent: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number }> {
    // For event attendance, we'll return the counts from the last recorded event
    // In a full implementation, we'd have a separate event_attendance table
    const [record] = await db.select().from(attendance)
      .where(eq(attendance.eventId, eventId))
      .orderBy(desc(attendance.recordedAt))
      .limit(1);
    
    if (!record) {
      return { eventId, totalPresent: 0, maleCount: 0, femaleCount: 0, adultCount: 0, youthCount: 0 };
    }

    // Parse the notes to extract counts if we stored them there
    // In production, use a proper table
    return { eventId, totalPresent: 0, maleCount: 0, femaleCount: 0, adultCount: 0, youthCount: 0 };
  }

  // Welfare
  async getWelfareCases(): Promise<WelfareCase[]> {
    return await db.select().from(welfareCases).orderBy(desc(welfareCases.date));
  }

  async createWelfareCase(data: InsertWelfareCase): Promise<WelfareCase> {
    const [wc] = await db.insert(welfareCases).values(data).returning();
    return wc;
  }

  async updateWelfareCase(id: number, data: Partial<InsertWelfareCase>): Promise<WelfareCase> {
    const [wc] = await db.update(welfareCases).set(data).where(eq(welfareCases.id, id)).returning();
    return wc;
  }

  // Evangelism
  async getEvangelismRecords(): Promise<EvangelismRecord[]> {
    return await db.select().from(evangelismRecords).orderBy(desc(evangelismRecords.contactDate));
  }

  async createEvangelismRecord(data: InsertEvangelismRecord): Promise<EvangelismRecord> {
    const [er] = await db.insert(evangelismRecords).values(data).returning();
    return er;
  }

  async updateEvangelismRecord(id: number, data: Partial<InsertEvangelismRecord>): Promise<EvangelismRecord> {
    const [er] = await db.update(evangelismRecords).set(data).where(eq(evangelismRecords.id, id)).returning();
    return er;
  }

  // Stats
  async getDashboardStats() {
    const [memberCount] = await db.select({ count: sql<number>`count(*)` }).from(members);
    const [newConverts] = await db.select({ count: sql<number>`count(*)` }).from(evangelismRecords).where(eq(evangelismRecords.status, 'new'));
    const [upcomingEvents] = await db.select({ count: sql<number>`count(*)` }).from(events).where(sql`${events.startTime} > NOW()`);
    
    // Simple sum of donations this month
    const [donationsThisMonth] = await db.select({ sum: sql<number>`sum(${donations.amount})` })
      .from(donations)
      .where(sql`EXTRACT(MONTH FROM ${donations.date}) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM ${donations.date}) = EXTRACT(YEAR FROM CURRENT_DATE)`);

    return {
      memberCount: Number(memberCount?.count || 0),
      attendanceTrend: 5, // Mock trend for now
      donationsThisMonth: Number(donationsThisMonth?.sum || 0),
      upcomingEvents: Number(upcomingEvents?.count || 0),
      newConverts: Number(newConverts?.count || 0),
    };
  }

  // === NOTIFICATION TEMPLATES ===
  async getNotificationTemplates(): Promise<NotificationTemplate[]> {
    return await db.select().from(notificationTemplates).orderBy(desc(notificationTemplates.createdAt));
  }

  async createNotificationTemplate(data: InsertNotificationTemplate): Promise<NotificationTemplate> {
    const [template] = await db.insert(notificationTemplates).values(data).returning();
    return template;
  }

  async updateNotificationTemplate(id: number, data: Partial<InsertNotificationTemplate>): Promise<NotificationTemplate> {
    const [template] = await db.update(notificationTemplates).set(data).where(eq(notificationTemplates.id, id)).returning();
    return template;
  }

  async deleteNotificationTemplate(id: number): Promise<void> {
    await db.delete(notificationTemplates).where(eq(notificationTemplates.id, id));
  }

  // === NOTIFICATION LOG ===
  async getNotificationLog(): Promise<NotificationLog[]> {
    return await db.select().from(notificationLog).orderBy(desc(notificationLog.createdAt));
  }

  async createNotificationLog(data: InsertNotificationLog): Promise<NotificationLog> {
    const [log] = await db.insert(notificationLog).values(data).returning();
    return log;
  }

  // Analytics
  async getAnalytics() {
    const [memberStats] = await db.select({
      total: sql<number>`count(*)`,
      active: sql<number>`count(*) FILTER (WHERE ${members.status} = 'active')`,
      inactive: sql<number>`count(*) FILTER (WHERE ${members.status} = 'inactive')`,
    }).from(members);

    const [donationStats] = await db.select({
      total: sql<number>`sum(${donations.amount})`,
      count: sql<number>`count(*)`,
      avg: sql<number>`avg(${donations.amount})`,
    }).from(donations);

    const donationMonthly = await db.select({
      month: sql<number>`EXTRACT(MONTH FROM ${donations.date})`,
      year: sql<number>`EXTRACT(YEAR FROM ${donations.date})`,
      total: sql<number>`sum(${donations.amount})`,
      count: sql<number>`count(*)`,
    }).from(donations)
    .groupBy(sql`EXTRACT(YEAR FROM ${donations.date})`, sql`EXTRACT(MONTH FROM ${donations.date})`)
    .orderBy(sql`EXTRACT(YEAR FROM ${donations.date})`, sql`EXTRACT(MONTH FROM ${donations.date})`);

    const eventAttendance = await db.select({
      month: sql<number>`EXTRACT(MONTH FROM ${events.startTime})`,
      year: sql<number>`EXTRACT(YEAR FROM ${events.startTime})`,
      count: sql<number>`count(*)`,
    }).from(events)
    .groupBy(sql`EXTRACT(YEAR FROM ${events.startTime})`, sql`EXTRACT(MONTH FROM ${events.startTime})`)
    .orderBy(sql`EXTRACT(YEAR FROM ${events.startTime})`, sql`EXTRACT(MONTH FROM ${events.startTime})`);

    const memberGrowth = await db.select({
      month: sql<number>`EXTRACT(MONTH FROM ${members.joinedDate})`,
      year: sql<number>`EXTRACT(YEAR FROM ${members.joinedDate})`,
      count: sql<number>`count(*)`,
    }).from(members)
    .groupBy(sql`EXTRACT(YEAR FROM ${members.joinedDate})`, sql`EXTRACT(MONTH FROM ${members.joinedDate})`)
    .orderBy(sql`EXTRACT(YEAR FROM ${members.joinedDate})`, sql`EXTRACT(MONTH FROM ${members.joinedDate})`);

    const attendanceStats = await db.select({
      month: sql<number>`EXTRACT(MONTH FROM ${attendance.recordedAt})`,
      year: sql<number>`EXTRACT(YEAR FROM ${attendance.recordedAt})`,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .groupBy(sql`EXTRACT(YEAR FROM ${attendance.recordedAt})`, sql`EXTRACT(MONTH FROM ${attendance.recordedAt})`)
    .orderBy(sql`EXTRACT(YEAR FROM ${attendance.recordedAt})`, sql`EXTRACT(MONTH FROM ${attendance.recordedAt})`);

    const ministryAttendance = await db.select({
      ministryId: meetings.ministryId,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .innerJoin(meetings, eq(attendance.meetingId, meetings.id))
    .groupBy(meetings.ministryId);

    // Get gender breakdown for attendance
    const genderBreakdown = await db.select({
      gender: attendance.gender,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(attendance.gender !== null)
    .groupBy(attendance.gender);

    // Get age group breakdown for attendance
    const ageGroupBreakdown = await db.select({
      ageGroup: attendance.ageGroup,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(attendance.ageGroup !== null)
    .groupBy(attendance.ageGroup);

    // Get monthly gender breakdown for trends
    const monthlyGenderBreakdown = await db.select({
      month: sql<number>`EXTRACT(MONTH FROM ${attendance.recordedAt})`,
      year: sql<number>`EXTRACT(YEAR FROM ${attendance.recordedAt})`,
      gender: attendance.gender,
      count: sql<number>`count(*)`,
    }).from(attendance)
    .where(attendance.gender !== null)
    .groupBy(sql`EXTRACT(YEAR FROM ${attendance.recordedAt})`, sql`EXTRACT(MONTH FROM ${attendance.recordedAt})`, attendance.gender)
    .orderBy(sql`EXTRACT(YEAR FROM ${attendance.recordedAt})`, sql`EXTRACT(MONTH FROM ${attendance.recordedAt})`);

    return {
      members: {
        total: Number(memberStats?.total || 0),
        active: Number(memberStats?.active || 0),
        inactive: Number(memberStats?.inactive || 0),
      },
      donations: {
        total: Number(donationStats?.total || 0),
        count: Number(donationStats?.count || 0),
        average: Number(donationStats?.avg || 0),
        monthly: donationMonthly.map((d: any) => ({
          month: `${d.year}-${String(d.month).padStart(2, '0')}`,
          total: Number(d.total || 0),
          count: Number(d.count || 0),
        })),
      },
      events: {
          monthly: eventAttendance.map((e: any) => ({
            month: `${e.year}-${String(e.month).padStart(2, '0')}`,
            count: Number(e.count || 0),
          })),
      },
      membersGrowth: memberGrowth.map((m: any) => ({
        month: `${m.year}-${String(m.month).padStart(2, '0')}`,
        count: Number(m.count || 0),
      })),
      attendance: {
        monthly: attendanceStats.map((a: any) => ({
          month: `${a.year}-${String(a.month).padStart(2, '0')}`,
          count: Number(a.count || 0),
        })),
        byMinistry: ministryAttendance.map((m: any) => ({
          ministryId: m.ministryId,
          count: Number(m.count || 0),
        })),
      },
      demographics: {
        gender: genderBreakdown.map((g: any) => ({
          gender: g.gender,
          count: Number(g.count || 0),
        })),
        ageGroup: ageGroupBreakdown.map((a: any) => ({
          ageGroup: a.ageGroup,
          count: Number(a.count || 0),
        })),
        monthlyGender: monthlyGenderBreakdown.map((mg: any) => ({
          month: `${mg.year}-${String(mg.month).padStart(2, '0')}`,
          gender: mg.gender,
          count: Number(mg.count || 0),
        })),
      },
    };
  }

  // === BANK ACCOUNTS ===
  async getBankAccounts(): Promise<BankAccount[]> {
    return await db.select().from(bankAccounts).orderBy(desc(bankAccounts.createdAt));
  }

  async createBankAccount(data: InsertBankAccount): Promise<BankAccount> {
    const [account] = await db.insert(bankAccounts).values(data).returning();
    return account;
  }

  async updateBankAccount(id: number, data: Partial<InsertBankAccount>): Promise<BankAccount> {
    const [account] = await db.update(bankAccounts).set(data).where(eq(bankAccounts.id, id)).returning();
    return account;
  }

  async deleteBankAccount(id: number): Promise<void> {
    await db.delete(bankAccounts).where(eq(bankAccounts.id, id));
  }
}

export const storage = new DatabaseStorage();