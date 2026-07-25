import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportToPDF(title: string, headers: string[], data: any[], filename?: string) {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(16);
  doc.text(title, 14, 15);
  
  // Add date
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);

  // Add table
  autoTable(doc, {
    head: [headers],
    body: data.map(row => headers.map(header => {
      const key = header.toLowerCase().replace(/\s+/g, '_');
      return row[key] !== undefined ? row[key] : '';
    })),
    startY: 28,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [26, 84, 144] },
  });

  // Save
  doc.save(`${filename || title.replace(/\s+/g, '_')}.pdf`);
}

export function exportMembersToPDF(members: any[]) {
  const data = members.map(m => ({
    Name: `${m.firstName} ${m.lastName}`,
    Email: m.email || '',
    Phone: m.phone || '',
    Status: m.status,
    Joined: m.joinedDate ? new Date(m.joinedDate).toLocaleDateString() : '',
  }));
  exportToPDF('Members Report', ['Name', 'Email', 'Phone', 'Status', 'Joined'], data, 'members');
}

export function exportEventsToPDF(events: any[]) {
  const data = events.map(e => ({
    Title: e.title,
    Date: e.startTime ? new Date(e.startTime).toLocaleString() : '',
    Location: e.location || '',
    Type: e.type,
  }));
  exportToPDF('Events Report', ['Title', 'Date', 'Location', 'Type'], data, 'events');
}

export function exportMinistriesToPDF(ministries: any[], members: any[]) {
  const data = ministries.map(m => {
    const leader = members.find((member: any) => member.id === m.leaderId);
    return {
      Name: m.name,
      Type: m.type,
      Leader: leader ? `${leader.firstName} ${leader.lastName}` : 'Not assigned',
      Description: m.description || '',
    };
  });
  exportToPDF('Ministries Report', ['Name', 'Type', 'Leader', 'Description'], data, 'ministries');
}

export function exportAnalyticsToPDF(analytics: any) {
  const data = [
    { Metric: 'Total Members', Value: analytics.members?.total || 0 },
    { Metric: 'Active Members', Value: analytics.members?.active || 0 },
    { Metric: 'Inactive Members', Value: analytics.members?.inactive || 0 },
    { Metric: 'Total Donations', Value: `$${((analytics.donations?.total || 0) / 100).toLocaleString()}` },
    { Metric: 'Average Donation', Value: `$${((analytics.donations?.average || 0) / 100).toLocaleString()}` },
    { Metric: 'Total Events', Value: analytics.events?.monthly?.reduce((sum: number, e: any) => sum + e.count, 0) || 0 },
  ];
  exportToPDF('Analytics Summary', ['Metric', 'Value'], data, 'analytics');
}

export function exportAttendanceToPDF(attendanceRecords: any[], meetingTitle?: string) {
  const data = attendanceRecords.map(r => ({
    Member: r.member ? `${r.member.firstName} ${r.member.lastName}` : `Member #${r.memberId}`,
    Status: r.status,
    Date: r.recordedAt ? new Date(r.recordedAt).toLocaleString() : '',
    Notes: r.notes || '',
  }));
  exportToPDF(
    meetingTitle ? `Attendance - ${meetingTitle}` : 'Attendance Report',
    ['Member', 'Status', 'Date', 'Notes'],
    data,
    'attendance'
  );
}