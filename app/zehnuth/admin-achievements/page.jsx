"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Header from '@/components/Header/Header';
import axios from 'axios';
import {
  Trophy, Star, BookOpen, Medal, CheckCircle2, XCircle,
  Search, Filter, Loader2, ArrowLeft, Image as ImageIcon,
  ExternalLink, Calendar, User, ShieldAlert, Clock, RefreshCw, X, Download,
  Wallet, Award, ChevronRight, TrendingUp, Sparkles, Layers, Info
} from 'lucide-react';
import { useNavigationRouter as useRouter } from '@/components/navigation/NavigationProvider';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ADMIN_EMAIL = 'krehmankoolivayal13889@gmail.com';

const LEAGUES = [
  { name: 'Diamond', min: 750, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-200', gradient: 'from-sky-500 to-blue-600' },
  { name: 'Platinum', min: 500, color: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-300', gradient: 'from-slate-400 to-slate-600' },
  { name: 'Emerald', min: 250, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', gradient: 'from-emerald-500 to-teal-600' },
  { name: 'Gold', min: 100, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', gradient: 'from-amber-400 to-amber-600' },
  { name: 'Bronze', min: 0, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', gradient: 'from-orange-400 to-amber-700' },
];

const getLeague = (points) => {
  return LEAGUES.find(l => points >= l.min) || LEAGUES[LEAGUES.length - 1];
};

const getNextLeague = (points) => {
  const currentIndex = LEAGUES.findIndex(l => points >= l.min);
  if (currentIndex <= 0) return null; // Already at Diamond
  return LEAGUES[currentIndex - 1];
};

const ACTIVITY_ICONS = {
  'Awards': <Trophy className="w-4 h-4 text-amber-500 shrink-0" />,
  'Publications': <BookOpen className="w-4 h-4 text-indigo-500 shrink-0" />,
  'Innovations': <Star className="w-4 h-4 text-amber-500 shrink-0" />,
  'Courses': <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />,
  'Essay': <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />,
  'Poem': <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />,
  'Story': <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />,
  'Full paper': <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />,
  'Abstract': <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />,
  '1st Place (Out)': <Medal className="w-4 h-4 text-yellow-500 shrink-0" />,
  '2nd Place (Out)': <Medal className="w-4 h-4 text-slate-400 shrink-0" />,
  '3rd Place (Out)': <Medal className="w-4 h-4 text-amber-600 shrink-0" />,
  'Paper presentation (State)': <Medal className="w-4 h-4 text-teal-500 shrink-0" />,
  'Paper presentation (National)': <Medal className="w-4 h-4 text-blue-500 shrink-0" />,
  'Paper presentation (International)': <Medal className="w-4 h-4 text-purple-500 shrink-0" />
};

export default function AdminAchievements() {
  const router = useRouter();
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pointsData, setPointsData] = useState([]);

  // Student Balances State
  const [studentBalances, setStudentBalances] = useState({});
  const [balancesLoaded, setBalancesLoaded] = useState(false);
  const [loadingBalances, setLoadingBalances] = useState(false);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState('all');

  // UI states & Modals
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedRemark, setSelectedRemark] = useState(null);
  const [selectedStudentForHistory, setSelectedStudentForHistory] = useState(null);
  const [studentHistoryPoints, setStudentHistoryPoints] = useState([]);
  const [loadingStudentHistory, setLoadingStudentHistory] = useState(false);

  // Pagination / Load More (First 100 records)
  const [visibleCount, setVisibleCount] = useState(100);

  // PDF Report Date Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);
  const [pdfStartDate, setPdfStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30); // Default to 30 days ago
    return d.toISOString().split('T')[0];
  });
  const [pdfEndDate, setPdfEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    const storedTeacher = localStorage.getItem('teacher');
    if (storedTeacher) {
      const teacherData = JSON.parse(storedTeacher);
      setTeacher(teacherData);

      const teacherId = teacherData.id || teacherData._id;
      if (teacherId) {
        axios.get(`/api/teachers/${teacherId}`)
          .then(res => {
            if (res.data) {
              const updatedTeacher = {
                ...teacherData,
                ...res.data,
                id: res.data._id
              };
              setTeacher(updatedTeacher);
              localStorage.setItem('teacher', JSON.stringify(updatedTeacher));

              const roles = Array.isArray(updatedTeacher.role) ? updatedTeacher.role : [updatedTeacher.role];
              const email = (updatedTeacher.email || updatedTeacher.EMAIL || '').trim().toLowerCase();
              if (email === ADMIN_EMAIL.toLowerCase() || roles.includes('zehnuth_admin') || email === 'test@gmail.com') {
                fetchAchievementsAndBalances();
              } else {
                setLoading(false);
              }
            } else {
              setLoading(false);
            }
          })
          .catch(err => {
            console.error("Error updating teacher data, falling back to local storage:", err);
            const roles = Array.isArray(teacherData.role) ? teacherData.role : [teacherData.role];
            const email = (teacherData.email || teacherData.EMAIL || '').trim().toLowerCase();
            if (email === ADMIN_EMAIL.toLowerCase() || roles.includes('zehnuth_admin') || email === 'test@gmail.com') {
              fetchAchievementsAndBalances();
            } else {
              setLoading(false);
            }
          });
      } else {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const fetchAchievementsAndBalances = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchAchievements(),
      fetchBalances()
    ]);
    setRefreshing(false);
    setLoading(false);
  };

  const fetchAchievements = async () => {
    try {
      const activities = [
        'Awards',
        'Publications',
        'Innovations',
        'Courses',
        '1st Place (Out)',
        '2nd Place (Out)',
        '3rd Place (Out)',
        'Participation (Out)',
        '1st Place (In)',
        '2nd Place (In)',
        '3rd Place (In)',
        'Participation (In)',
        'Paper presentation (State)',
        'Paper presentation (National)',
        'Paper presentation (International)',
        'Keynote address',
        'Khutba',
        'Other presentations (Out)',
        'Speech',
        'Other presentations (In)',
        'Essay',
        'Poem',
        'Story',
        'Full paper',
        'Abstract'
      ].join(',');
      const res = await axios.get(`/api/zehnuth/points?activities=${activities}`);
      setPointsData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching achievements data:", err);
    }
  };

  const fetchBalances = async () => {
    setLoadingBalances(true);
    try {
      const res = await axios.get('/api/zehnuth/points?leaderboard=true');
      const leaderboardData = Array.isArray(res.data) ? res.data : [];
      const balanceMap = {};
      leaderboardData.forEach((item, index) => {
        const sid = item.student?._id || item._id;
        if (sid) {
          balanceMap[sid] = {
            totalPoints: item.totalPoints || 0,
            achievementCount: item.achievementCount || 0,
            rank: index + 1,
            mentorName: item.mentorName || null,
            student: item.student
          };
        }
      });
      setStudentBalances(balanceMap);
      setBalancesLoaded(true);
    } catch (err) {
      console.error("Error fetching student balances:", err);
    } finally {
      setLoadingBalances(false);
    }
  };

  const handleOpenStudentHistory = async (student) => {
    if (!student?._id) return;
    setSelectedStudentForHistory(student);
    setLoadingStudentHistory(true);
    try {
      const res = await axios.get(`/api/zehnuth/points?studentId=${student._id}&status=approved`);
      setStudentHistoryPoints(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching student point history:", err);
      setStudentHistoryPoints([]);
    } finally {
      setLoadingStudentHistory(false);
    }
  };

  const emailStr = (teacher?.email || teacher?.EMAIL || '').trim().toLowerCase();
  const isZehnuthAdmin = teacher && (
    emailStr === ADMIN_EMAIL.toLowerCase() ||
    emailStr === 'test@gmail.com' ||
    (Array.isArray(teacher.role) ? teacher.role.includes('zehnuth_admin') : teacher.role === 'zehnuth_admin')
  );

  // Get dynamic unique classes for filtering
  const classList = useMemo(() => {
    return Array.from(new Set(pointsData.map(p => p.studentId?.CLASS).filter(Boolean))).sort();
  }, [pointsData]);

  // Filter implementation
  const filteredData = useMemo(() => {
    return pointsData.filter(item => {
      if (item.status !== 'approved') return false;
      const student = item.studentId || {};
      const studentName = (student["SHORT NAME"] || student["FULL NAME"] || "").toLowerCase();
      const adNo = (student.ADNO || "").toString();
      const searchMatch = studentName.includes(searchTerm.toLowerCase()) || adNo.includes(searchTerm);
      const classMatch = classFilter === 'all' || student.CLASS === classFilter;
      const activityMatch = activityFilter === 'all' || item.activity === activityFilter;

      return searchMatch && classMatch && activityMatch;
    });
  }, [pointsData, searchTerm, classFilter, activityFilter]);

  // Reset pagination to first 100 whenever filters change
  useEffect(() => {
    setVisibleCount(100);
  }, [searchTerm, classFilter, activityFilter]);

  // Paginated records (First 100 initially, expanded via Load More)
  const displayedData = useMemo(() => {
    return filteredData.slice(0, visibleCount);
  }, [filteredData, visibleCount]);

  // Approved items and metrics
  const approvedItems = useMemo(() => pointsData.filter(p => p.status === 'approved'), [pointsData]);

  const rewardStudents = useMemo(() => {
    return Object.values(studentBalances)
      .filter(balance => balance.totalPoints > 200 && balance.student)
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [studentBalances]);

  const metrics = useMemo(() => {
    const totalApprovedPoints = approvedItems.reduce((sum, p) => sum + (p.points || 0), 0);
    const uniqueStudents = new Set(approvedItems.map(p => p.studentId?._id).filter(Boolean)).size;
    const totalCompetitions = approvedItems.filter(p => ['1st Place (Out)', '2nd Place (Out)', '3rd Place (Out)'].includes(p.activity)).length;
    const totalWritings = approvedItems.filter(p => ['Essay', 'Poem', 'Story', 'Full paper', 'Abstract'].includes(p.activity)).length;

    return {
      totalApprovedPoints,
      uniqueStudents,
      totalCompetitions,
      totalWritings,
      totalRecords: approvedItems.length
    };
  }, [approvedItems]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStudentBalanceInfo = (studentId) => {
    if (!studentId) return { totalPoints: 0, rank: '-', league: getLeague(0) };
    const balance = studentBalances[studentId];
    if (balance) {
      return {
        totalPoints: balance.totalPoints,
        rank: balance.rank,
        league: getLeague(balance.totalPoints),
        achievementCount: balance.achievementCount,
        mentorName: balance.mentorName
      };
    }
    // Fallback: calculate from locally loaded approvedItems if balances endpoint not yet cached
    const localStudentPoints = approvedItems
      .filter(p => (p.studentId?._id || p.studentId) === studentId)
      .reduce((sum, p) => sum + (p.points || 0), 0);
    return {
      totalPoints: localStudentPoints,
      rank: '-',
      league: getLeague(localStudentPoints),
      achievementCount: 0,
      mentorName: null
    };
  };

  const downloadRewardsPDF = () => {
    if (rewardStudents.length === 0) return;

    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text('ZEHNUTH Rewards', 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Students with more than 200 points', 14, 25);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 31);

    autoTable(doc, {
      startY: 38,
      head: [['Rank', 'Student', 'Class', 'Points']],
      body: rewardStudents.map((balance, index) => {
        const student = balance.student || {};
        return [
          index + 1,
          student['SHORT NAME'] || student['FULL NAME'] || 'Unknown Student',
          student.CLASS || '-',
          balance.totalPoints.toLocaleString()
        ];
      }),
      theme: 'grid',
      headStyles: { fillColor: [245, 158, 11], textColor: [255, 255, 255] },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 28, halign: 'right', fontStyle: 'bold' }
      }
    });

    doc.save(`zehnuth-rewards-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const generatePDFReport = async (startDateInput = pdfStartDate, endDateInput = pdfEndDate) => {
    if (!pointsData || pointsData.length === 0) {
      alert("No data available to generate report.");
      return;
    }

    const startPeriodDate = startDateInput ? new Date(startDateInput) : new Date(Date.now() - 30 * 86400000);
    startPeriodDate.setHours(0, 0, 0, 0);
    const endPeriodDate = endDateInput ? new Date(endDateInput) : new Date();
    endPeriodDate.setHours(23, 59, 59, 999);
    const formattedStartStr = startPeriodDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const formattedEndStr = endPeriodDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const inWindow = p => {
      if (p.status !== 'approved' || !p.createdAt) return false;
      const d = new Date(p.createdAt);
      return d >= startPeriodDate && d <= endPeriodDate;
    };
    let sourcePoints = pointsData;
    try {
      const allRes = await axios.get('/api/zehnuth/points?status=approved');
      if (Array.isArray(allRes.data)) sourcePoints = allRes.data;
    } catch (err) {
      console.error("Failed to fetch all approved points, using local data", err);
    }
    const approved = sourcePoints.filter(inWindow);
    if (approved.length === 0) {
      alert("No approved data in the selected date range.");
      return;
    }

    setIsGeneratingPdf(true);

    try {
      const doc = new jsPDF();
      const primaryColor = [79, 70, 229]; // Indigo-600
      const secondaryColor = [241, 245, 249]; // Slate-100
      const textColor = [30, 41, 59]; // Slate-800
      const lightText = [100, 116, 139]; // Slate-500

      const drawPageHeader = (title, subtitle) => {
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(0, 0, 210, 30, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text(title, 14, 18);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(subtitle || `Generated: ${new Date().toLocaleString()}`, 14, 25);
      };

      const drawBarChart = (doc, title, data, x, y, width, height, color = primaryColor) => {
        if (!data || data.length === 0) return;

        const maxVal = Math.max(...data.map(d => d.value));
        const chartTitleY = y;

        doc.setFontSize(14);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(title, x, chartTitleY);

        const chartTop = chartTitleY + 10;
        const chartBottom = chartTop + height;
        const chartLeft = x + 25;
        const chartRight = chartLeft + width;
        const chartHeight = height;
        const chartWidth = width;

        // Draw axes
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.line(chartLeft, chartBottom, chartRight, chartBottom);
        doc.line(chartLeft, chartBottom, chartLeft, chartTop);

        // Draw Y-axis labels and grid lines
        doc.setFontSize(8);
        doc.setTextColor(lightText[0], lightText[1], lightText[2]);
        doc.setFont("helvetica", "normal");

        const numTicks = 5;
        for (let i = 0; i <= numTicks; i++) {
          const tickVal = maxVal === 0 ? 0 : (maxVal / numTicks) * i;
          const tickY = chartBottom - (chartHeight / numTicks) * i;

          doc.text(Math.round(tickVal).toString(), chartLeft - 5, tickY + 3, { align: "right" });
          if (i > 0) {
            doc.setDrawColor(241, 245, 249);
            doc.line(chartLeft, tickY, chartRight, tickY);
          }
        }

        // Draw bars
        const barPadding = 8;
        const totalBarSpace = chartWidth / data.length;
        const barWidth = Math.min(totalBarSpace - barPadding, 25);

        data.forEach((d, i) => {
          const barHeight = maxVal === 0 ? 0 : (d.value / maxVal) * chartHeight;
          const barX = chartLeft + (totalBarSpace * i) + (totalBarSpace - barWidth) / 2;
          const barY = chartBottom - barHeight;

          doc.setFillColor(226, 232, 240);
          doc.rect(barX + 1, barY + 1, barWidth, barHeight, 'F');

          doc.setFillColor(color[0], color[1], color[2]);
          doc.rect(barX, barY, barWidth, barHeight, 'F');

          doc.setFontSize(8);
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          doc.setFont("helvetica", "bold");
          doc.text(d.value.toString() + (d.suffix || ""), barX + barWidth / 2, barY - 2, { align: "center" });

          doc.setFontSize(7);
          doc.setTextColor(lightText[0], lightText[1], lightText[2]);
          doc.setFont("helvetica", "bold");
          const splitLabel = doc.splitTextToSize(d.label, totalBarSpace);
          doc.text(splitLabel, barX + barWidth / 2, chartBottom + 5, { align: "center" });
        });
      };

      // ---------- Shared helpers ----------
      const nameOf = (s) => s?.["SHORT NAME"] || s?.["FULL NAME"] || 'Unknown';
      const firstName = (s) => s?.["SHORT NAME"]?.split(' ')[0] || s?.["FULL NAME"]?.split(' ')[0] || 'Unknown';
      const sectionTitle = (text, y) => {
        doc.setFontSize(13);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(text, 14, y);
      };
      const drawTable = (head, body, startY) => {
        autoTable(doc, {
          startY,
          head: [head],
          body,
          theme: 'grid',
          headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
          alternateRowStyles: { fillColor: secondaryColor },
          styles: { fontSize: 9, cellPadding: 3 }
        });
        return doc.lastAutoTable.finalY;
      };
      const nextY = (y, need = 40) => {
        if (y + need > 280) {
          doc.addPage();
          return 20;
        }
        return y;
      };
      const getCategory = (activity) => {
        if (['Awards', 'Publications', 'Innovations', 'Courses'].includes(activity)) return 'Achievements';
        if (['Essay', 'Poem', 'Story', 'Full paper', 'Abstract'].includes(activity)) return 'Writings';
        if (['Paper presentation (State)', 'Paper presentation (National)', 'Paper presentation (International)', 'Keynote address', 'Khutba', 'Other presentations (Out)', 'Speech', 'Other presentations (In)'].includes(activity)) return 'Presentations';
        return 'Competitions';
      };
      const sIdOf = (item) => item.studentId?._id || item.studentId;

      // ---------- Aggregations ----------
      const totalPoints = approved.reduce((sum, i) => sum + (i.points || 0), 0);
      const activeStudentIds = new Set(approved.map(sIdOf).filter(Boolean));

      const classStats = {};
      const studentStats = {};
      const categoryStats = {};
      const activityStats = {};
      const mentorStats = {};

      approved.forEach(item => {
        const pts = item.points || 0;
        const sId = sIdOf(item);
        const cls = item.studentId?.CLASS || 'Unknown';
        const act = item.activity || 'Unknown';
        const cat = getCategory(act);

        if (!classStats[cls]) classStats[cls] = { count: 0, points: 0, students: {} };
        classStats[cls].count += 1;
        classStats[cls].points += pts;
        if (sId) {
          classStats[cls].students[sId] = classStats[cls].students[sId] || { student: item.studentId, points: 0 };
          classStats[cls].students[sId].points += pts;
        }

        if (sId) {
          if (!studentStats[sId]) studentStats[sId] = { student: typeof item.studentId === 'object' ? item.studentId : {}, points: 0, count: 0 };
          studentStats[sId].points += pts;
          studentStats[sId].count += 1;
        }

        if (!categoryStats[cat]) categoryStats[cat] = { count: 0, points: 0, students: {} };
        categoryStats[cat].count += 1;
        categoryStats[cat].points += pts;
        if (sId) {
          categoryStats[cat].students[sId] = categoryStats[cat].students[sId] || { student: item.studentId, points: 0, count: 0 };
          categoryStats[cat].students[sId].points += pts;
          categoryStats[cat].students[sId].count += 1;
        }

        if (!activityStats[act]) activityStats[act] = { count: 0, points: 0, students: {} };
        activityStats[act].count += 1;
        activityStats[act].points += pts;
        if (sId) {
          activityStats[act].students[sId] = activityStats[act].students[sId] || { student: item.studentId, points: 0 };
          activityStats[act].students[sId].points += pts;
        }

        const mentor = studentBalances[sId]?.mentorName;
        if (mentor) {
          if (!mentorStats[mentor]) mentorStats[mentor] = { points: 0, students: new Set() };
          mentorStats[mentor].points += pts;
          mentorStats[mentor].students.add(sId);
        }
      });

      const topOf = (obj) => Object.values(obj).sort((a, b) => b.points - a.points)[0];
      const topClassName = Object.keys(classStats).sort((a, b) => classStats[b].points - classStats[a].points)[0];
      const topStudent = Object.values(studentStats).sort((a, b) => b.points - a.points)[0];
      const topCategoryName = Object.keys(categoryStats).sort((a, b) => categoryStats[b].points - categoryStats[a].points)[0];
      const totalSubmissions = approved.length;

      // Previous window of equal length
      const spanMs = endPeriodDate.getTime() - startPeriodDate.getTime();
      const prevEnd = new Date(startPeriodDate.getTime() - 1);
      const prevStart = new Date(prevEnd.getTime() - spanMs);
      const prevItems = sourcePoints.filter(p => {
        if (p.status !== 'approved' || !p.createdAt) return false;
        const d = new Date(p.createdAt);
        return d >= prevStart && d <= prevEnd;
      });
      const prevPoints = prevItems.reduce((sum, i) => sum + (i.points || 0), 0);
      const prevActive = new Set(prevItems.map(sIdOf).filter(Boolean)).size;
      const pctChange = (cur, prev) => prev === 0 ? (cur === 0 ? '0%' : 'New') : `${cur >= prev ? '+' : ''}${(((cur - prev) / prev) * 100).toFixed(1)}%`;

      // ---------- PAGE 1: Summary ----------
      drawPageHeader("ZEHNUTH Analytical Report", `Period: ${formattedStartStr} - ${formattedEndStr}`);

      const trackedStudents = Object.keys(studentBalances).length;
      const tiles = [
        { label: 'Total Points', value: totalPoints.toLocaleString() },
        { label: 'Records', value: String(totalSubmissions) },
        { label: 'Active Students', value: String(activeStudentIds.size) },
        { label: 'Participation', value: trackedStudents > 0 ? `${((activeStudentIds.size / trackedStudents) * 100).toFixed(1)}%` : '-' }
      ];
      tiles.forEach((t, i) => {
        const x = 14 + i * 47.5;
        doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.roundedRect(x, 40, 43.5, 24, 3, 3, 'F');
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(lightText[0], lightText[1], lightText[2]);
        doc.text(t.label.toUpperCase(), x + 4, 48);
        doc.setFontSize(16);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(t.value, x + 4, 59);
      });

      const highlights = [
        ['Top Class', topClassName ? `Class ${topClassName} (${classStats[topClassName].points} pts)` : '-'],
        ['Top Student', topStudent ? `${nameOf(topStudent.student)} (${topStudent.points} pts)` : '-'],
        ['Top Category', topCategoryName ? `${topCategoryName} (${categoryStats[topCategoryName].points} pts)` : '-']
      ];
      highlights.forEach(([k, v], i) => {
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.text(`${k}:`, 14, 75 + i * 7);
        doc.setFont("helvetica", "normal");
        doc.text(v, 46, 75 + i * 7);
      });

      sectionTitle("Comparison with Previous Period", 102);
      const prevLabel = `${prevStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${prevEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      drawTable(
        ['Metric', 'This Period', `Previous (${prevLabel})`, 'Change'],
        [
          ['Total Points', totalPoints, prevPoints, pctChange(totalPoints, prevPoints)],
          ['Records', totalSubmissions, prevItems.length, pctChange(totalSubmissions, prevItems.length)],
          ['Active Students', activeStudentIds.size, prevActive, pctChange(activeStudentIds.size, prevActive)]
        ],
        106
      );

      // Trend: daily (<=14d), weekly (<=100d), monthly otherwise
      const spanDays = Math.ceil(spanMs / 86400000) + 1;
      const bucketKey = (d) => {
        if (spanDays <= 14) return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        if (spanDays <= 100) {
          const idx = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - startPeriodDate.getTime()) / (7 * 86400000));
          return startPeriodDate.getTime() + idx * 7 * 86400000;
        }
        return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      };
      const trendMap = {};
      approved.forEach(item => {
        const k = bucketKey(new Date(item.createdAt));
        trendMap[k] = (trendMap[k] || 0) + (item.points || 0);
      });
      const trendData = Object.keys(trendMap).map(Number).sort((a, b) => a - b).slice(-14).map(k => ({
        label: new Date(k).toLocaleDateString('en-US', spanDays > 100 ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }),
        value: trendMap[k]
      }));
      const trendTitle = spanDays <= 14 ? "Points Trend (Daily)" : spanDays <= 100 ? "Points Trend (Weekly)" : "Points Trend (Monthly)";
      drawBarChart(doc, trendTitle, trendData, 14, 160, 150, 60, [14, 165, 233]);

      // ---------- PAGE 2: Class Participation ----------
      doc.addPage();
      drawPageHeader("Class Participation", `Period: ${formattedStartStr} - ${formattedEndStr}`);

      const classData = Object.keys(classStats).map(cls => ({
        label: `Class ${cls}`,
        value: Number(((classStats[cls].count / totalSubmissions) * 100).toFixed(1)),
        suffix: '%'
      })).sort((a, b) => b.value - a.value).slice(0, 8);
      drawBarChart(doc, "Class Participation", classData, 14, 45, 150, 60, [14, 165, 233]);

      sectionTitle("Class Performance Overview", 135);
      const classTableData = Object.keys(classStats)
        .sort((a, b) => classStats[b].points - classStats[a].points)
        .map(cls => {
          const top = topOf(classStats[cls].students);
          return [
            `Class ${cls}`,
            classStats[cls].count,
            `${((classStats[cls].count / totalSubmissions) * 100).toFixed(1)}%`,
            classStats[cls].points,
            top ? nameOf(top.student) : '-',
            top ? top.points : '-'
          ];
        });
      drawTable(['Class', 'Submissions', 'Share %', 'Points', 'Top Student', 'Top Pts'], classTableData, 140);

      // ---------- PAGE 3: Categories ----------
      doc.addPage();
      drawPageHeader("Activity Categories Analysis", "Distribution across domains");

      const catCountData = Object.keys(categoryStats).map(cat => ({ label: cat, value: categoryStats[cat].count })).sort((a, b) => b.value - a.value);
      const catPointsData = Object.keys(categoryStats).map(cat => ({ label: cat, value: categoryStats[cat].points })).sort((a, b) => b.value - a.value);
      const subCatData = Object.keys(activityStats).map(sub => ({ label: sub, value: activityStats[sub].count })).sort((a, b) => b.value - a.value).slice(0, 6);

      drawBarChart(doc, "Records by Category", catCountData, 14, 45, 150, 55, [16, 185, 129]);
      drawBarChart(doc, "Points by Category", catPointsData, 14, 122, 150, 55, [99, 102, 241]);
      drawBarChart(doc, "Top Sub-Categories (Activities)", subCatData, 14, 199, 150, 55, [245, 158, 11]);

      // ---------- PAGE 4: Top students per category / activity ----------
      doc.addPage();
      drawPageHeader("Top Students by Category", `Period: ${formattedStartStr} - ${formattedEndStr}`);

      const catRows = [];
      Object.keys(categoryStats).sort((a, b) => categoryStats[b].points - categoryStats[a].points).forEach(cat => {
        Object.values(categoryStats[cat].students)
          .sort((a, b) => b.points - a.points)
          .slice(0, 3)
          .forEach((s, i) => {
            catRows.push([i === 0 ? cat : '', i + 1, nameOf(s.student), s.student?.CLASS || '-', s.count, s.points]);
          });
      });
      let y = drawTable(['Category', 'Rank', 'Student', 'Class', 'Records', 'Points'], catRows, 40);

      y = nextY(y + 12, 50);
      sectionTitle("Top Student per Activity (Top 5 Most Recorded)", y);
      const actRows = Object.keys(activityStats)
        .sort((a, b) => activityStats[b].count - activityStats[a].count)
        .slice(0, 5)
        .map(act => {
          const top = topOf(activityStats[act].students);
          return [act, activityStats[act].count, top ? nameOf(top.student) : '-', top?.student?.CLASS || '-', top ? top.points : '-'];
        });
      drawTable(['Activity', 'Records', 'Top Student', 'Class', 'Points'], actRows, y + 4);

      // ---------- PAGE 5: Top students, new achievers, mentors ----------
      doc.addPage();
      drawPageHeader("Top Performing Students", `Period: ${formattedStartStr} - ${formattedEndStr}`);

      const periodLeaderboard = Object.values(studentStats).sort((a, b) => b.points - a.points);
      const top5PeriodForChart = periodLeaderboard.slice(0, 5).map(s => ({ label: firstName(s.student), value: s.points, suffix: ' pts' }));

      if (top5PeriodForChart.length > 0 && top5PeriodForChart[0].value > 0) {
        drawBarChart(doc, "Top 5 Earners in Selected Period", top5PeriodForChart, 14, 45, 150, 60, [236, 72, 153]);
      } else {
        doc.setFontSize(11);
        doc.setTextColor(lightText[0], lightText[1], lightText[2]);
        doc.text("No points recorded for students in this selected date period.", 14, 55);
      }

      sectionTitle("Top 20 Students (Selected Period)", 135);
      y = drawTable(
        ['Rank', 'Student Name', 'ADNO', 'Class', 'Records', 'Period Points'],
        periodLeaderboard.slice(0, 20).map((s, i) => [i + 1, nameOf(s.student), s.student.ADNO || '-', s.student.CLASS || '-', s.count, `${s.points} PTS`]),
        140
      );

      // New achievers: no approved record before window start
      const priorIds = new Set();
      sourcePoints.forEach(p => {
        if (p.status === 'approved' && p.createdAt && new Date(p.createdAt) < startPeriodDate) {
          const id = sIdOf(p);
          if (id) priorIds.add(id);
        }
      });
      const newAchievers = Object.keys(studentStats).filter(id => !priorIds.has(id)).map(id => studentStats[id]).sort((a, b) => b.points - a.points);
      y = nextY(y + 12, 50);
      sectionTitle(`New Achievers (${newAchievers.length} first-time scorers)`, y);
      y = drawTable(
        ['#', 'Student Name', 'ADNO', 'Class', 'Points'],
        newAchievers.length > 0
          ? newAchievers.slice(0, 10).map((s, i) => [i + 1, nameOf(s.student), s.student.ADNO || '-', s.student.CLASS || '-', s.points])
          : [['-', 'No first-time scorers in this period', '-', '-', '-']],
        y + 4
      );

      // Mentor view
      const mentorRows = Object.keys(mentorStats)
        .sort((a, b) => mentorStats[b].points - mentorStats[a].points)
        .slice(0, 5)
        .map((m, i) => [i + 1, m, mentorStats[m].students.size, mentorStats[m].points]);
      if (mentorRows.length > 0) {
        y = nextY(y + 12, 50);
        sectionTitle("Top Mentors (by mentee points)", y);
        drawTable(['#', 'Mentor', 'Active Mentees', 'Points'], mentorRows, y + 4);
      }

      // ---------- PAGE 6: Out of Campus Works ----------
      const OUT_OF_CAMPUS = [
        '1st Place (Out)', '2nd Place (Out)', '3rd Place (Out)', 'Participation (Out)',
        'Paper presentation (State)', 'Paper presentation (National)', 'Paper presentation (International)',
        'Keynote address', 'Khutba', 'Other presentations (Out)'
      ];
      const outItems = approved.filter(item => OUT_OF_CAMPUS.includes(item.activity));

      doc.addPage();
      drawPageHeader("Out of Campus Works", `Period: ${formattedStartStr} - ${formattedEndStr}`);

      if (outItems.length === 0) {
        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(lightText[0], lightText[1], lightText[2]);
        doc.text("No out of campus works recorded in this period.", 14, 50);
      } else {
        const outPoints = outItems.reduce((sum, i) => sum + (i.points || 0), 0);
        const outStudents = new Set(outItems.map(sIdOf).filter(Boolean)).size;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.text(`${outItems.length} records  |  ${outPoints} points  |  ${outStudents} students`, 14, 44);

        sectionTitle("Summary by Activity", 56);
        const outActStats = {};
        outItems.forEach(item => {
          const act = item.activity;
          if (!outActStats[act]) outActStats[act] = { count: 0, points: 0, students: new Set() };
          outActStats[act].count += 1;
          outActStats[act].points += item.points || 0;
          const id = sIdOf(item);
          if (id) outActStats[act].students.add(id);
        });
        drawTable(
          ['Activity', 'Records', 'Students', 'Points'],
          OUT_OF_CAMPUS.filter(a => outActStats[a]).map(a => [a, outActStats[a].count, outActStats[a].students.size, outActStats[a].points]),
          60
        );
      }

      doc.save(`Zehnuth_Analysis_Report_${startDateInput || 'Period'}_to_${endDateInput || new Date().toISOString().split('T')[0]}.pdf`);
      setIsPdfModalOpen(false);
    } catch (err) {
      console.error("Error generating PDF:", err);
      alert("An error occurred while generating the PDF report. Please try again.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4">
        <Loader2 className="animate-spin text-indigo-600 w-10 h-10 mb-3" />
        <p className="text-slate-500 font-black uppercase tracking-widest text-[11px]">Loading Dashboard & Balances...</p>
      </div>
    );
  }

  if (!teacher || !isZehnuthAdmin) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <main className="max-w-xl mx-auto px-4 pt-28 pb-12 text-center">
          <div className="w-20 h-20 bg-rose-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6 text-rose-500 shadow-sm border border-rose-100">
            <ShieldAlert size={36} />
          </div>
          <h1 className="text-2xl font-black text-slate-800 uppercase italic">Access Denied</h1>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-3 leading-relaxed">
            This administrative page is restricted to ZEHNUTH Admins only.
          </p>
          <button
            onClick={() => router.push('/')}
            className="mt-8 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black uppercase text-xs tracking-widest transition-all active:scale-95 shadow-lg shadow-slate-200"
          >
            Go Back Home
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-500 selection:text-white pb-16">
      <Header />

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-12">

        {/* Page Title & Actions Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 sm:p-2.5 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-100 shrink-0">
                <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                ZEHNUTH <span className="bg-gradient-to-r from-indigo-500 to-blue-600 bg-clip-text text-transparent">achievements</span>
              </h1>
            </div>
            {/* <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1.5 pl-0.5">
              Manage awards, presentations, competitions, and monitor student point balances in real-time.
            </p> */}
          </div>

          {/* Action Buttons Toolbar */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">


            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5"
            >
              <Download size={14} />
              <span>PDF Report</span>
            </button>

            <button
              onClick={() => setIsRewardsModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-md shadow-amber-100 flex items-center justify-center gap-1.5"
            >
              <Award size={14} />
              <span>Rewards</span>
            </button>


          </div>
        </div>

        {/* Quick Analytics & Balance Metrics Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Points</p>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1 flex items-center gap-1.5">
                
                  {metrics.totalApprovedPoints.toLocaleString()}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl text-amber-600 flex items-center justify-center shrink-0">
                <Sparkles size={20} />
              </div>
            </div>
            <div className="mt-2 text-[10px] font-bold text-slate-400 flex items-center gap-1">
               {metrics.totalRecords} achievements logged
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Active Students</p>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1 flex items-center gap-1.5">
                  {metrics.uniqueStudents}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl text-indigo-600 flex items-center justify-center shrink-0">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="mt-2 text-[10px] font-bold text-slate-400 flex items-center gap-1">
               {Object.keys(studentBalances).length} balances tracked
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Competitions</p>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1 flex items-center gap-1.5">
                  {metrics.totalCompetitions}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl text-rose-600 flex items-center justify-center shrink-0">
                <Award size={20} />
              </div>
            </div>
            <div className="mt-2 text-[10px] font-bold text-slate-400">
              External 1st/2nd/3rd places
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Writings & Articles</p>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1 flex items-center gap-1.5">
                  {metrics.totalWritings}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl text-emerald-600 flex items-center justify-center shrink-0">
                <Trophy size={20} />
              </div>
            </div>
            <div className="mt-2 text-[10px] font-bold text-slate-400">
              Essays, poems & papers
            </div>
          </div>
        </div>

        {/* Filters Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 shadow-sm mb-6 sm:mb-8 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <div className="flex items-center gap-2">
              <Filter size={15} className="text-indigo-600" />
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-widest">Filter Records</h2>
            </div>
            {(searchTerm || classFilter !== 'all' || activityFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setClassFilter('all');
                  setActivityFilter('all');
                }}
                className="text-[10px] font-black uppercase text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1"
              >
                <X size={12} /> Reset Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {/* Search Input */}
            <div className="relative col-span-1 sm:col-span-2 lg:col-span-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Student Name or AD No..."
                className="w-full bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-xs font-bold text-slate-700 outline-none transition-all pl-11"
              />

              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Activity Filter */}
            <div>
              <select
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-xs font-bold text-slate-600 outline-none cursor-pointer transition-all"
              >
                <option value="all">🏆 All Activities</option>
                <optgroup label="Achievements">
                  <option value="Awards">Awards</option>
                  <option value="Publications">Publications</option>
                  <option value="Innovations">Innovations</option>
                  <option value="Courses">Courses</option>
                </optgroup>
                <optgroup label="Writings">
                  <option value="Essay">Essay</option>
                  <option value="Poem">Poem</option>
                  <option value="Story">Story</option>
                  <option value="Full paper">Full paper</option>
                  <option value="Abstract">Abstract</option>
                </optgroup>
                <optgroup label="Presentations">
                  <option value="Paper presentation (State)">Paper presentation (State)</option>
                  <option value="Paper presentation (National)">Paper presentation (National)</option>
                  <option value="Paper presentation (International)">Paper presentation (International)</option>
                  <option value="Keynote address">Keynote address</option>
                  <option value="Khutba">Khutba</option>
                  <option value="Other presentations (Out)">Other presentations (Out)</option>
                  <option value="Speech">Speech</option>
                  <option value="Other presentations (In)">Other presentations (In)</option>
                </optgroup>
                <optgroup label="Competitions">
                  <option value="1st Place (Out)">1st Place (Out)</option>
                  <option value="2nd Place (Out)">2nd Place (Out)</option>
                  <option value="3rd Place (Out)">3rd Place (Out)</option>
                  <option value="Participation (Out)">Participation (Out)</option>
                  <option value="1st Place (In)">1st Place (In)</option>
                  <option value="2nd Place (In)">2nd Place (In)</option>
                  <option value="3rd Place (In)">3rd Place (In)</option>
                  <option value="Participation (In)">Participation (In)</option>
                </optgroup>
              </select>
            </div>

            {/* Class Filter */}
            <div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-xs font-bold text-slate-600 outline-none cursor-pointer transition-all"
              >
                <option value="all">🏫 All Classes</option>
                {classList.map(cls => (
                  <option key={cls} value={cls}>Class {cls}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Container */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-50 flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Layers size={13} className="text-indigo-500" />
              Showing {Math.min(visibleCount, filteredData.length)} of {filteredData.length} records
            </span>
            <div className="text-[10px] font-bold text-slate-400">
              {balancesLoaded ? (
                <span className="text-emerald-600 font-black flex items-center gap-1">
                  <CheckCircle2 size={12} /> Balances Active
                </span>
              ) : (
                <span className="text-slate-400 italic">Click 'Load Balance' to sync ranks</span>
              )}
            </div>
          </div>

          {filteredData.length > 0 ? (
            <>
              {/* Desktop Table View (>= lg) */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6">Student</th>
                      <th className="py-4 px-6">Class</th>
                      <th className="py-4 px-6">Activity</th>
                      <th className="py-4 px-6">Points Added</th>
                      <th className="py-4 px-6">Proof</th>
                      <th className="py-4 px-6">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
                    {displayedData.map((item) => {
                      return (
                        <tr key={item._id} className="hover:bg-slate-50/60 transition-colors group">
                          <td className="py-4 px-6 text-slate-400 whitespace-nowrap">
                            {formatDate(item.createdAt)}
                          </td>
                          <td className="py-4 px-6">
                            <div className="font-black text-slate-800 uppercase italic">
                              {item.studentId?.["SHORT NAME"] || item.studentId?.["FULL NAME"]}
                            </div>
                            <div className="text-[9px] text-slate-400 tracking-wider">
                              ADNO: {item.studentId?.ADNO}
                            </div>
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-black">
                              Class {item.studentId?.CLASS || 'N/A'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              {ACTIVITY_ICONS[item.activity] || <Trophy className="w-4 h-4 text-slate-400 shrink-0" />}
                              <span className="font-extrabold uppercase text-slate-800 text-[11px] truncate max-w-[200px]">
                                {item.activity}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1 font-black text-amber-500 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-xl text-xs">
                              <Star size={13} fill="currentColor" />
                              <span>+{item.points}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            {item.imageUrl ? (
                              <button
                                onClick={() => setSelectedImage({ url: item.imageUrl, title: `${item.studentId?.["SHORT NAME"] || 'Student'} - ${item.activity}` })}
                                className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 relative group/img flex items-center justify-center bg-slate-50 hover:border-indigo-400 transition-all active:scale-95"
                              >
                                <img src={item.imageUrl} alt="Proof" className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-300" />
                                <div className="absolute inset-0 bg-indigo-600/30 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <ExternalLink size={12} />
                                </div>
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-300 font-bold italic uppercase">-</span>
                            )}
                          </td>
                          <td className="py-4 px-6 max-w-[160px]">
                            {item.remarks ? (
                              <button
                                onClick={() => setSelectedRemark({ content: item.remarks, title: `${item.studentId?.["SHORT NAME"]}'s Remark` })}
                                className="text-left text-slate-500 hover:text-indigo-600 truncate block w-full outline-none text-xs"
                              >
                                {item.remarks}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-300 font-bold italic uppercase">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards View (< lg) */}
              <div className="lg:hidden p-3.5 sm:p-4 space-y-3.5 bg-slate-50/50">
                {displayedData.map((item) => {
                  return (
                    <div
                      key={item._id}
                      className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-3.5"
                    >
                      {/* Top Bar: Date & League Rank */}
                      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-50 pb-2.5">
                        <span className="flex items-center gap-1.5">
                          <Calendar size={12} className="text-slate-400" />
                          {formatDate(item.createdAt)}
                        </span>
                      </div>

                      {/* Student Info */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-black text-slate-800 text-sm sm:text-base uppercase italic leading-tight">
                            {item.studentId?.["SHORT NAME"] || item.studentId?.["FULL NAME"]}
                          </h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                            AD No: <span className="text-slate-600">{item.studentId?.ADNO}</span> • <span className="text-indigo-600 font-black">Class {item.studentId?.CLASS || 'N/A'}</span>
                          </p>
                        </div>
                      </div>

                      {/* Activity & Points Box */}
                      <div className="bg-slate-50 rounded-xl sm:rounded-2xl p-3 sm:p-4 space-y-3 border border-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {ACTIVITY_ICONS[item.activity] || <Trophy className="w-4 h-4 text-slate-400 shrink-0" />}
                            <span className="font-black uppercase text-slate-800 text-xs sm:text-[13px] truncate">
                              {item.activity}
                            </span>
                          </div>
                          <div className="inline-flex items-center gap-1 font-black text-amber-500 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-lg text-xs shrink-0">
                            <Star size={12} fill="currentColor" />
                            <span>+{item.points} PTS</span>
                          </div>
                        </div>

                        {item.remarks && (
                          <div className="border-t border-slate-200/60 pt-2 text-xs text-slate-600 font-medium italic leading-relaxed">
                            "{item.remarks}"
                          </div>
                        )}
                      </div>

                      {/* Proof button if available */}
                      {item.imageUrl && (
                        <div className="pt-1">
                          <button
                            onClick={() => setSelectedImage({ url: item.imageUrl, title: `${item.studentId?.["SHORT NAME"] || 'Student'} - ${item.activity}` })}
                            className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 active:scale-95 border border-slate-100"
                          >
                            <ImageIcon size={14} /> View Evidence Proof
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Load More Pagination Button */}
              {visibleCount < filteredData.length && (
                <div className="p-4 sm:p-6 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs font-bold text-slate-500">
                    Showing <span className="text-slate-900 font-black">{Math.min(visibleCount, filteredData.length)}</span> of <span className="text-slate-900 font-black">{filteredData.length}</span> records
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => setVisibleCount(prev => prev + 100)}
                      className="flex-1 sm:flex-initial px-5 py-2.5 sm:py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                    >
                      <span>Load More ({Math.min(100, filteredData.length - visibleCount)} More)</span>
                      <ChevronRight size={14} />
                    </button>
                    <button
                      onClick={() => setVisibleCount(filteredData.length)}
                      className="px-4 py-2.5 sm:py-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm"
                      title="Show all remaining records"
                    >
                      Load All
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 sm:p-16 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Trophy size={28} />
              </div>
              <h3 className="text-slate-700 font-black uppercase italic text-sm">No Achievements Found</h3>
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">
                Try adjusting your search criteria or filter dropdowns.
              </p>
            </div>
          )}
        </div>

      </main>

      {/* Lightbox / Proof Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setSelectedImage(null)}></div>
          <div className="relative bg-white max-w-3xl w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-6 duration-300 max-h-[92vh] flex flex-col">

            <div className="p-4 sm:p-6 flex items-center justify-between border-b border-slate-100 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                  <ImageIcon size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase italic truncate">Evidence File</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{selectedImage.title}</p>
                </div>
              </div>
              <button onClick={() => setSelectedImage(null)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-all">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 sm:p-6 flex-1 overflow-auto flex items-center justify-center bg-slate-900/5">
              <img src={selectedImage.url} alt="Proof" className="max-h-[55vh] sm:max-h-[60vh] object-contain rounded-xl shadow-md border border-slate-200" />
            </div>

            <div className="p-4 sm:p-6 border-t border-slate-100 flex items-center justify-end gap-2 bg-white">
              <button
                onClick={() => setSelectedImage(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-black uppercase text-[10px] tracking-wider transition-all"
              >
                Close
              </button>
              <a
                href={selectedImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black uppercase text-[10px] tracking-wider transition-all active:scale-95 shadow-md flex items-center gap-2"
              >
                Open Original <ExternalLink size={12} />
              </a>
            </div>

          </div>
        </div>
      )}

      {/* Remarks Dialog Modal */}
      {selectedRemark && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setSelectedRemark(null)}></div>
          <div className="relative bg-white max-w-md w-full rounded-2xl sm:rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-6 duration-300">

            <div className="p-5 sm:p-6 flex items-center justify-between border-b border-slate-100 bg-white">
              <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase italic">{selectedRemark.title || 'Remarks Details'}</h3>
              <button onClick={() => setSelectedRemark(null)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full transition-all">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 bg-slate-50">
              <p className="text-slate-700 text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-line bg-white p-4 sm:p-5 rounded-xl border border-slate-100 italic shadow-inner">
                "{selectedRemark.content}"
              </p>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 flex justify-end bg-white">
              <button
                onClick={() => setSelectedRemark(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Student Balance & Points Breakdown Modal */}
      {selectedStudentForHistory && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setSelectedStudentForHistory(null)}></div>
          <div className="relative bg-white max-w-2xl w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-6 duration-300 max-h-[90vh] flex flex-col">

            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Wallet size={22} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800 uppercase italic leading-tight">
                    {selectedStudentForHistory["SHORT NAME"] || selectedStudentForHistory["FULL NAME"]}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    ADNO: {selectedStudentForHistory.ADNO} • Class {selectedStudentForHistory.CLASS || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentForHistory(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Balance Overview Card */}
            {(() => {
              const balanceInfo = getStudentBalanceInfo(selectedStudentForHistory._id);
              const league = balanceInfo.league;
              const nextLeague = getNextLeague(balanceInfo.totalPoints);
              const progressPct = nextLeague
                ? Math.min(100, Math.round(((balanceInfo.totalPoints - league.min) / (nextLeague.min - league.min)) * 100))
                : 100;

              return (
                <div className="p-4 sm:p-6 bg-slate-50 border-b border-slate-100 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-sm">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Total Balance</p>
                      <p className="text-lg sm:text-xl font-black text-amber-500 flex items-center gap-1 mt-0.5">
                        <Star size={16} fill="currentColor" />
                        {balanceInfo.totalPoints} PTS
                      </p>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-sm">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Current League</p>
                      <p className={`text-sm sm:text-base font-black ${league.color} mt-1`}>
                        {league.name}
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1 bg-white p-3 rounded-xl border border-slate-200/70 shadow-sm">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Leaderboard Rank</p>
                      <p className="text-sm sm:text-base font-black text-indigo-600 mt-1">
                        #{balanceInfo.rank}
                      </p>
                    </div>
                  </div>

                  {nextLeague && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200/70 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                        <span>Progress to <span className="font-black text-indigo-600">{nextLeague.name}</span></span>
                        <span>{balanceInfo.totalPoints} / {nextLeague.min} PTS</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }}></div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Modal Body: Point History List */}
            <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-2.5">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                Approved Achievement Records ({studentHistoryPoints.length})
              </h4>

              {loadingStudentHistory ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Loader2 className="animate-spin text-indigo-600 mx-auto w-6 h-6" />
                  <p className="text-xs font-bold uppercase tracking-wider">Fetching History...</p>
                </div>
              ) : studentHistoryPoints.length > 0 ? (
                studentHistoryPoints.map((rec) => (
                  <div key={rec._id} className="bg-white p-3.5 rounded-xl border border-slate-200/70 flex items-center justify-between gap-3 hover:border-indigo-200 transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {ACTIVITY_ICONS[rec.activity] || <Trophy className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                        <p className="text-xs font-black uppercase text-slate-800 truncate">{rec.activity}</p>
                      </div>
                      <p className="text-[9px] font-bold text-slate-400 mt-0.5">
                        {formatDate(rec.createdAt)} {rec.remarks ? `• "${rec.remarks}"` : ''}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 font-black text-amber-500 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-lg text-xs shrink-0">
                      <Star size={12} fill="currentColor" />
                      +{rec.points}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs font-bold uppercase tracking-wider">
                  No approved points recorded yet.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 flex justify-end bg-white">
              <button
                onClick={() => setSelectedStudentForHistory(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Rewards Eligible Students Popup Modal */}
      {isRewardsModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setIsRewardsModalOpen(false)}
          ></div>
          <div className="relative bg-white max-w-lg w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-6 duration-300">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800 uppercase italic leading-tight">
                    Rewards
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    Students with more than 200 points
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsRewardsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full transition-all"
                aria-label="Close rewards popup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto bg-slate-50/50 p-3 sm:p-4">
              {loadingBalances ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400">
                  <Loader2 size={24} className="animate-spin text-amber-500 mb-3" />
                  <p className="text-[10px] font-black uppercase tracking-wider">Loading student points...</p>
                </div>
              ) : rewardStudents.length > 0 ? (
                <div className="space-y-2">
                  {rewardStudents.map((balance, index) => {
                    const student = balance.student;
                    const studentName = student?.["SHORT NAME"] || student?.["FULL NAME"] || 'Unknown Student';
                    return (
                      <div
                        key={student?._id || index}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-black shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-800 uppercase italic truncate">{studentName}</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                              {student?.CLASS || 'Class not available'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-100 px-3 py-1.5 text-amber-600 shrink-0">
                          <Star size={12} fill="currentColor" />
                          <span className="text-xs font-black">{balance.totalPoints.toLocaleString()} pts</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <Award size={28} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-xs font-black uppercase italic text-slate-600">No eligible students</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                    No student currently has more than 200 points.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between bg-white">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {rewardStudents.length} eligible {rewardStudents.length === 1 ? 'student' : 'students'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={downloadRewardsPDF}
                  disabled={rewardStudents.length === 0}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                  title="Download rewards PDF"
                >
                  <Download size={14} />
                  <span className="hidden sm:inline">PDF</span>
                </button>
                <button
                  onClick={() => setIsRewardsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Report Date Selector Popup Modal */}
      {isPdfModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => !isGeneratingPdf && setIsPdfModalOpen(false)}
          ></div>
          <div className="relative bg-white max-w-md w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-6 duration-300">

            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Download size={20} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800 uppercase italic leading-tight">
                    Generate PDF Report
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    Select date for Latest Top 10 Toppers
                  </p>
                </div>
              </div>
              <button
                onClick={() => !isGeneratingPdf && setIsPdfModalOpen(false)}
                disabled={isGeneratingPdf}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full transition-all disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 bg-slate-50/50">

              {/* Quick Presets */}
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-2">
                  Quick Period Presets
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(() => {
                    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    const now = new Date();
                    const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
                    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
                    const presets = [
                      { label: 'Last 7 Days', start: daysAgo(7), end: now },
                      { label: 'This Month', start: new Date(now.getFullYear(), now.getMonth(), 1), end: now },
                      { label: 'Last 30 Days', start: daysAgo(30), end: now },
                      { label: lastMonthStart.toLocaleDateString('en-US', { month: 'long' }), start: lastMonthStart, end: lastMonthEnd },
                    ];
                    return presets.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setPdfStartDate(fmt(p.start));
                          setPdfEndDate(fmt(p.end));
                        }}
                        className="p-2 bg-white hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded-xl text-[11px] font-black transition-all active:scale-95 text-slate-700 shadow-sm"
                      >
                        {p.label}
                      </button>
                    ));
                  })()}
                </div>
              </div>

              {/* Start Date Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-600 tracking-wider block">
                  Topper Points Starting Date
                </label>
                <input
                  type="date"
                  value={pdfStartDate}
                  max={pdfEndDate || new Date().toISOString().split('T')[0]}
                  onChange={(e) => setPdfStartDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none transition-all shadow-sm"
                />
              </div>

              {/* End Date Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-600 tracking-wider block">
                  Topper Points Ending Date
                </label>
                <input
                  type="date"
                  value={pdfEndDate}
                  min={pdfStartDate || undefined}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setPdfEndDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl p-3 text-xs font-bold text-slate-700 outline-none transition-all shadow-sm"
                />
              </div>

              {/* Period Summary Information Box */}
              <div className="bg-indigo-50/70 border border-indigo-100/80 rounded-xl p-3.5 space-y-1.5 text-indigo-900">
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <Calendar size={13} className="text-indigo-600 shrink-0" />
                  <span>Selected Date Window:</span>
                </div>
                <div className="text-[11px] font-bold text-slate-600 pl-4 leading-relaxed">
                  <span className="font-black text-indigo-700">
                    {pdfStartDate ? new Date(pdfStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Custom'}
                  </span>
                  {' '}→{' '}
                  <span className="font-black text-indigo-700">
                    {pdfEndDate ? new Date(pdfEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today'}
                  </span>
                </div>
               
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-end gap-2 bg-white">
              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={() => setIsPdfModalOpen(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-black uppercase text-[10px] tracking-wider transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGeneratingPdf || !pdfStartDate || !pdfEndDate || pdfEndDate < pdfStartDate}
                onClick={() => generatePDFReport(pdfStartDate, pdfEndDate)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black uppercase text-[10px] tracking-wider transition-all active:scale-95 shadow-md shadow-indigo-100 flex items-center gap-2 disabled:opacity-50"
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    <span>Download PDF</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
