"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigationRouter as useRouter } from '@/components/navigation/NavigationProvider';
import { Loader2, RefreshCw, Copy, Check, Download } from 'lucide-react';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { API_PORT } from '@/Constants';
import PortalSkeleton from '@/components/StudentPortal/PortalSkeleton';

export default function ControlsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [student, setStudent] = useState(null);

    // Active Top Module: 'zehnuth' | 'leave'
    const [activeTab, setActiveTab] = useState('zehnuth');

    // ----------------------------------------------------
    // 1. ZEHNUTH ANALYTICS STATE
    // ----------------------------------------------------
    const [points, setPoints] = useState([]);
    const [selectedMonths, setSelectedMonths] = useState([]);
    const [refreshingZehnuth, setRefreshingZehnuth] = useState(false);
    const [copied, setCopied] = useState(false);

    // ----------------------------------------------------
    // 2. LEAVE ANALYTICS STATE
    // ----------------------------------------------------
    const [leaves, setLeaves] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [selectedYearId, setSelectedYearId] = useState('');
    const [leaveLoading, setLeaveLoading] = useState(false);
    const [refreshingLeaves, setRefreshingLeaves] = useState(false);
    const [leaveSearch, setLeaveSearch] = useState('');
    const [classFilter, setClassFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [exportingPdf, setExportingPdf] = useState(false);
    const [exportingLeaveDaysPdf, setExportingLeaveDaysPdf] = useState(false);
    const [exportingMedicalPdf, setExportingMedicalPdf] = useState(false);
    const [exportingSessionsPdf, setExportingSessionsPdf] = useState(false);

    // Initial load: Profile & Data
    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        const token = localStorage.getItem('studentToken');
        if (!token) {
            router.push('/students-login');
            return;
        }

        try {
            setLoading(true);
            // 1. Fetch student profile
            const profileRes = await axios.get(`${API_PORT}/students/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const profileData = profileRes.data;

            // Restrict page access to StudentAdmin role
            const roles = Array.isArray(profileData.role) ? profileData.role : [profileData.role];
            const normalizedRoles = roles.map(r => String(r || '').toLowerCase());
            if (!normalizedRoles.includes('studentadmin')) {
                router.push('/students-portal');
                return;
            }
            setStudent(profileData);

            // 2. Fetch Zehnuth Points
            const pointsRes = await axios.get(`${API_PORT}/zehnuth/points?status=approved`);
            setPoints(pointsRes.data || []);

            // 3. Fetch Academic Years
            const yearsRes = await axios.get(`${API_PORT}/academic-years`);
            const yearsData = Array.isArray(yearsRes.data) ? yearsRes.data : [];
            setAcademicYears(yearsData);

            // Find active academic year ID
            const activeYear = yearsData.find(y => y.isActive);
            const initialYearId = activeYear ? activeYear._id : (yearsData[0]?._id || 'all');
            setSelectedYearId(initialYearId);

            // 4. Fetch Leaves for initial year
            const leavesUrl = initialYearId === 'all' 
                ? `${API_PORT}/leave?all=true` 
                : `${API_PORT}/leave?academicYearId=${initialYearId}`;
            const leavesRes = await axios.get(leavesUrl);
            setLeaves(leavesRes.data || []);

        } catch (err) {
            console.error("Error loading Controls page data:", err);
            if (err.response?.status === 401) {
                localStorage.removeItem('studentToken');
                router.push('/students-login');
            }
        } finally {
            setLoading(false);
        }
    };

    // ----------------------------------------------------
    // ZEHNUTH ACTIONS & CALCULATIONS
    // ----------------------------------------------------
    const handleRefreshZehnuth = async () => {
        setRefreshingZehnuth(true);
        try {
            const pointsRes = await axios.get(`${API_PORT}/zehnuth/points?status=approved`);
            setPoints(pointsRes.data || []);
        } catch (err) {
            console.error("Error refreshing points data:", err);
        } finally {
            setRefreshingZehnuth(false);
        }
    };

    const getMonthSortKey = (dateStr) => {
        const d = new Date(dateStr);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    };

    const getMonthLabel = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    };

    const availableMonths = useMemo(() => {
        const monthsMap = {};
        points.forEach(p => {
            if (p.createdAt) {
                const key = getMonthSortKey(p.createdAt);
                const label = getMonthLabel(p.createdAt);
                monthsMap[key] = label;
            }
        });
        return Object.keys(monthsMap)
            .sort((a, b) => b.localeCompare(a))
            .map(key => ({ key, label: monthsMap[key] }));
    }, [points]);

    const toggleMonth = (key) => {
        if (selectedMonths.includes(key)) {
            setSelectedMonths(selectedMonths.filter(m => m !== key));
        } else {
            setSelectedMonths([...selectedMonths, key]);
        }
    };

    const clearMonthFilters = () => {
        setSelectedMonths([]);
    };

    const filteredPoints = useMemo(() => {
        if (selectedMonths.length === 0) return points;
        return points.filter(p => {
            if (!p.createdAt) return false;
            const key = getMonthSortKey(p.createdAt);
            return selectedMonths.includes(key);
        });
    }, [points, selectedMonths]);

    const allUniqueClasses = useMemo(() => {
        const classes = new Set();
        points.forEach(p => {
            if (p.studentId && p.studentId.CLASS !== undefined) {
                classes.add(Number(p.studentId.CLASS));
            }
        });
        return Array.from(classes).sort((a, b) => a - b);
    }, [points]);

    const classWiseData = useMemo(() => {
        const classMap = {};
        allUniqueClasses.forEach(classNum => {
            classMap[classNum] = {
                classNum,
                totalPoints: 0,
                studentsCount: new Set(),
                submissionsCount: 0
            };
        });

        filteredPoints.forEach(p => {
            const st = p.studentId;
            if (!st) return;
            const classNum = Number(st.CLASS);
            if (isNaN(classNum)) return;

            if (!classMap[classNum]) {
                classMap[classNum] = {
                    classNum,
                    totalPoints: 0,
                    studentsCount: new Set(),
                    submissionsCount: 0
                };
            }

            classMap[classNum].totalPoints += Number(p.points) || 0;
            classMap[classNum].submissionsCount += 1;
            if (st._id) {
                classMap[classNum].studentsCount.add(st._id.toString());
            }
        });

        return Object.values(classMap)
            .map(c => ({
                ...c,
                uniqueStudentsCount: c.studentsCount.size
            }))
            .sort((a, b) => b.totalPoints - a.totalPoints);
    }, [filteredPoints, allUniqueClasses]);

    const zehnuthStats = useMemo(() => {
        const totalApprovedPoints = filteredPoints.reduce((sum, p) => sum + (Number(p.points) || 0), 0);
        const totalSubmissions = filteredPoints.length;
        const topClass = classWiseData.length > 0 && classWiseData[0].totalPoints > 0 
            ? `Class ${classWiseData[0].classNum}` 
            : 'N/A';
            
        return { totalApprovedPoints, totalSubmissions, topClass };
    }, [filteredPoints, classWiseData]);

    const maxPoints = useMemo(() => {
        if (classWiseData.length === 0) return 1;
        const maxVal = Math.max(...classWiseData.map(c => c.totalPoints));
        return maxVal > 0 ? maxVal : 1;
    }, [classWiseData]);

    const handleCopy = () => {
        let monthHeader = 'All Months';
        if (selectedMonths.length > 0) {
            const labels = selectedMonths.map(key => {
                const found = availableMonths.find(m => m.key === key);
                return found ? found.label : key;
            });
            monthHeader = labels.join(', ');
        }

        const rows = classWiseData.map(item => 
            `class ${item.classNum}: ${item.totalPoints} points (${item.uniqueStudentsCount} achievers, ${item.submissionsCount} submissions)`
        );

        const textToCopy = `${monthHeader}\n${rows.join('\n')}`;

        navigator.clipboard.writeText(textToCopy)
            .then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            })
            .catch(err => {
                console.error("Failed to copy to clipboard:", err);
            });
    };

    // ----------------------------------------------------
    // LEAVE ANALYTICS ACTIONS & CALCULATIONS
    // ----------------------------------------------------
    const fetchLeavesForYear = async (yearId) => {
        setLeaveLoading(true);
        try {
            const leavesUrl = yearId === 'all' 
                ? `${API_PORT}/leave?all=true` 
                : `${API_PORT}/leave?academicYearId=${yearId}`;
            const res = await axios.get(leavesUrl);
            setLeaves(res.data || []);
        } catch (err) {
            console.error("Error fetching leaves for session:", err);
        } finally {
            setLeaveLoading(false);
        }
    };

    const handleYearChange = (yearId) => {
        setSelectedYearId(yearId);
        fetchLeavesForYear(yearId);
    };

    const handleRefreshLeaves = async () => {
        setRefreshingLeaves(true);
        try {
            await fetchLeavesForYear(selectedYearId);
        } finally {
            setRefreshingLeaves(false);
        }
    };

    // Selected Year Name
    const selectedYearName = useMemo(() => {
        if (selectedYearId === 'all') return 'All Academic Sessions';
        const found = academicYears.find(y => y._id === selectedYearId);
        return found ? found.name : 'Selected Session';
    }, [selectedYearId, academicYears]);

    // Unique Classes in Leaves
    const leaveClassesList = useMemo(() => {
        const classes = new Set();
        leaves.forEach(l => {
            const classNum = l.studentId?.CLASS;
            if (classNum !== undefined && classNum !== null && !isNaN(Number(classNum))) {
                classes.add(Number(classNum));
            }
        });
        return Array.from(classes).sort((a, b) => a - b);
    }, [leaves]);

    // Class-wise Leaves Breakdown
    const classWiseLeaves = useMemo(() => {
        const classMap = {};
        leaveClassesList.forEach(cls => {
            classMap[cls] = {
                classNum: cls,
                totalLeaves: 0,
                uniqueStudents: new Set(),
                statusCounts: { returned: 0, active: 0, scheduled: 0, late: 0, pending: 0 },
                reasonsMap: {}
            };
        });

        leaves.forEach(l => {
            const st = l.studentId;
            if (!st) return;
            const cls = Number(st.CLASS);
            if (isNaN(cls)) return;

            if (!classMap[cls]) {
                classMap[cls] = {
                    classNum: cls,
                    totalLeaves: 0,
                    uniqueStudents: new Set(),
                    statusCounts: { returned: 0, active: 0, scheduled: 0, late: 0, pending: 0 },
                    reasonsMap: {}
                };
            }

            classMap[cls].totalLeaves += 1;
            if (st._id) {
                classMap[cls].uniqueStudents.add(st._id.toString());
            }

            // Status counts
            const stStatus = String(l.status || 'scheduled').toLowerCase();
            if (classMap[cls].statusCounts[stStatus] !== undefined) {
                classMap[cls].statusCounts[stStatus] += 1;
            } else {
                classMap[cls].statusCounts.scheduled += 1;
            }

            // Reason count within class
            const rsn = (l.reason || 'Other').trim();
            classMap[cls].reasonsMap[rsn] = (classMap[cls].reasonsMap[rsn] || 0) + 1;
        });

        return Object.values(classMap).map(item => {
            let topReason = 'N/A';
            let topCount = 0;
            Object.entries(item.reasonsMap).forEach(([r, count]) => {
                if (count > topCount) {
                    topCount = count;
                    topReason = r;
                }
            });

            return {
                ...item,
                uniqueStudentsCount: item.uniqueStudents.size,
                topReason: topReason !== 'N/A' ? `${topReason} (${topCount})` : 'N/A'
            };
        }).sort((a, b) => b.totalLeaves - a.totalLeaves);
    }, [leaves, leaveClassesList]);

    // Max Leaves in a Class for Progress Bar
    const maxClassLeaves = useMemo(() => {
        if (classWiseLeaves.length === 0) return 1;
        const maxVal = Math.max(...classWiseLeaves.map(c => c.totalLeaves));
        return maxVal > 0 ? maxVal : 1;
    }, [classWiseLeaves]);

    // Reasons Distribution
    const reasonAnalytics = useMemo(() => {
        const map = {};
        const studentMap = {};

        leaves.forEach(l => {
            const r = (l.reason || 'Other').trim();
            map[r] = (map[r] || 0) + 1;
            if (!studentMap[r]) studentMap[r] = new Set();
            if (l.studentId?._id) studentMap[r].add(l.studentId._id.toString());
        });

        const total = leaves.length || 1;
        return Object.keys(map)
            .map(reason => ({
                reason,
                count: map[reason],
                percentage: Math.round((map[reason] / total) * 100),
                uniqueStudents: studentMap[reason]?.size || 0
            }))
            .sort((a, b) => b.count - a.count);
    }, [leaves]);

    // Top 10 reasons for concise display and PDF
    const top10Reasons = useMemo(() => {
        return reasonAnalytics.slice(0, 10);
    }, [reasonAnalytics]);

    // Leave Overall Stats Summary
    const leaveStatsSummary = useMemo(() => {
        const totalLeaves = leaves.length;
        const uniqueStudentsSet = new Set();
        let returnedCount = 0;
        let activeCount = 0;
        let scheduledCount = 0;
        let lateCount = 0;

        leaves.forEach(l => {
            if (l.studentId?._id) uniqueStudentsSet.add(l.studentId._id.toString());
            const s = String(l.status || '').toLowerCase();
            if (s === 'returned') returnedCount++;
            else if (s === 'active') activeCount++;
            else if (s === 'late') lateCount++;
            else scheduledCount++;
        });

        const topClass = classWiseLeaves.length > 0 && classWiseLeaves[0].totalLeaves > 0
            ? `Class ${classWiseLeaves[0].classNum}`
            : 'N/A';
        const topClassLeaves = classWiseLeaves.length > 0 ? classWiseLeaves[0].totalLeaves : 0;

        const topReasonObj = reasonAnalytics.length > 0 ? reasonAnalytics[0] : null;
        const topReason = topReasonObj ? topReasonObj.reason : 'N/A';
        const topReasonCount = topReasonObj ? topReasonObj.count : 0;
        const topReasonPct = topReasonObj ? topReasonObj.percentage : 0;

        return {
            totalLeaves,
            uniqueStudentsCount: uniqueStudentsSet.size,
            returnedCount,
            activeCount: activeCount + lateCount,
            scheduledCount,
            topClass,
            topClassLeaves,
            topReason,
            topReasonCount,
            topReasonPct
        };
    }, [leaves, classWiseLeaves, reasonAnalytics]);

    // Filtered Detailed Leaves List
    const filteredLeaves = useMemo(() => {
        return leaves.filter(l => {
            // Search filter
            if (leaveSearch.trim()) {
                const query = leaveSearch.toLowerCase();
                const sName = String(l.studentId?.["FULL NAME"] || l.studentId?.["SHORT NAME"] || '').toLowerCase();
                const adno = String(l.studentId?.ADNO || '');
                const reason = String(l.reason || '').toLowerCase();
                if (!sName.includes(query) && !adno.includes(query) && !reason.includes(query)) {
                    return false;
                }
            }
            // Class filter
            if (classFilter !== 'all') {
                if (String(l.studentId?.CLASS) !== String(classFilter)) {
                    return false;
                }
            }
            // Status filter
            if (statusFilter !== 'all') {
                if (String(l.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
                    return false;
                }
            }
            return true;
        });
    }, [leaves, leaveSearch, classFilter, statusFilter]);

    // ----------------------------------------------------
    // PDF EXPORT FUNCTION (Class-wise + Top 10 Reasons Summary)
    // ----------------------------------------------------
    const handleExportPDF = () => {
        try {
            setExportingPdf(true);
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

            // Brand Header Banner
            doc.setFillColor(10, 132, 198); // Brand Blue #0A84C6
            doc.rect(0, 0, 210, 26, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor(255, 255, 255);
            doc.text('STUDENTS PORTAL | LEAVE REPORT ANALYTICS', 14, 12);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(225, 240, 255);
            doc.text(`Academic Session: ${selectedYearName}   |   Generated On: ${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 14, 19);

            let currentY = 34;

            // Section 1: Executive Summary Box
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(14, currentY, 182, 28, 3, 3, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(30, 41, 59);
            doc.text('EXECUTIVE SUMMARY & KEY METRICS', 18, currentY + 7);

            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);

            // Metrics row
            doc.text(`• Total Leaves Recorded:`, 18, currentY + 14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(`${leaveStatsSummary.totalLeaves} leaves (${leaveStatsSummary.uniqueStudentsCount} unique students)`, 56, currentY + 14);

            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text(`• Top Leave-Taking Class:`, 18, currentY + 21);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(`${leaveStatsSummary.topClass} (${leaveStatsSummary.topClassLeaves} leaves)`, 56, currentY + 21);

            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text(`• Primary Reason:`, 112, currentY + 14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(`${leaveStatsSummary.topReason} (${leaveStatsSummary.topReasonCount} times, ${leaveStatsSummary.topReasonPct}%)`, 140, currentY + 14);

            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text(`• Returned vs Active:`, 112, currentY + 21);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(`${leaveStatsSummary.returnedCount} returned / ${leaveStatsSummary.activeCount} active`, 140, currentY + 21);

            currentY += 35;

            // Section 2: Class-Wise Leave Table
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(30, 41, 59);
            doc.text('1. Class-wise Leave Distribution', 14, currentY);

            const classTableRows = classWiseLeaves.map((c, idx) => [
                idx + 1,
                `Class ${c.classNum}`,
                c.totalLeaves,
                c.uniqueStudentsCount,
                c.statusCounts.active + c.statusCounts.late,
                c.statusCounts.returned,
                c.topReason
            ]);

            autoTable(doc, {
                startY: currentY + 3,
                head: [['#', 'Class', 'Total Leaves', 'Unique Students', 'Active/Late', 'Returned', 'Top Reason']],
                body: classTableRows.length > 0 ? classTableRows : [['-', 'No data', '0', '0', '0', '0', '-']],
                theme: 'grid',
                headStyles: { 
                    fillColor: [10, 132, 198], 
                    textColor: [255, 255, 255], 
                    fontStyle: 'bold',
                    fontSize: 8,
                    halign: 'center'
                },
                bodyStyles: { 
                    fontSize: 8,
                    textColor: [51, 65, 85]
                },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 10 },
                    1: { fontStyle: 'bold', cellWidth: 25 },
                    2: { halign: 'center', cellWidth: 24 },
                    3: { halign: 'center', cellWidth: 26 },
                    4: { halign: 'center', cellWidth: 22 },
                    5: { halign: 'center', cellWidth: 22 },
                    6: { cellWidth: 'auto' }
                },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                margin: { left: 14, right: 14 }
            });

            currentY = doc.lastAutoTable.finalY + 12;

            if (currentY > 210) {
                doc.addPage();
                currentY = 20;
            }

            // Section 3: Reasons Distribution Table (Top 10 Only)
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(30, 41, 59);
            doc.text('2. Top 10 Most Frequent Leave Reasons', 14, currentY);

            const reasonTableRows = top10Reasons.map((r, idx) => [
                idx + 1,
                r.reason,
                r.count,
                `${r.percentage}%`,
                r.uniqueStudents
            ]);

            autoTable(doc, {
                startY: currentY + 3,
                head: [['#', 'Reason Category (Top 10)', 'Total Occurrences', 'Percentage Share', 'Unique Students']],
                body: reasonTableRows.length > 0 ? reasonTableRows : [['-', 'No data', '0', '0%', '0']],
                theme: 'grid',
                headStyles: { 
                    fillColor: [71, 85, 105], 
                    textColor: [255, 255, 255], 
                    fontStyle: 'bold',
                    fontSize: 8,
                    halign: 'center'
                },
                bodyStyles: { 
                    fontSize: 8,
                    textColor: [51, 65, 85]
                },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 10 },
                    1: { fontStyle: 'bold', cellWidth: 60 },
                    2: { halign: 'center', cellWidth: 35 },
                    3: { halign: 'center', cellWidth: 35 },
                    4: { halign: 'center', cellWidth: 42 }
                },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                margin: { left: 14, right: 14 }
            });

            // Add page numbers
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setTextColor(148, 163, 184);
                doc.text(
                    `Leave Report Analytics • Page ${i} of ${pageCount} • Generated by StudentAdmin`,
                    105,
                    290,
                    { align: 'center' }
                );
            }

            const cleanSessionName = selectedYearName.replace(/[^a-zA-Z0-9]/g, '_');
            doc.save(`Leave_Report_${cleanSessionName}_${new Date().toISOString().split('T')[0]}.pdf`);

        } catch (err) {
            console.error("Error exporting PDF:", err);
            alert("Failed to export PDF. Please try again.");
        } finally {
            setExportingPdf(false);
        }
    };

    // ----------------------------------------------------
    // LEAVE DAYS BY REASON PDF (leave records only)
    // ----------------------------------------------------
    const LEAVE_DAY_REASON_COLUMNS = ['Medical Leave', 'Official Leave', 'Casual Leave'];

    const getLeaveReasonCategory = (reason) => {
        const normalized = String(reason || '').trim().toLowerCase();
        if (
            normalized.includes('medical') ||
            normalized.includes('room') ||
            normalized.includes('hospital')
        ) return 'Medical Leave';
        if (
            normalized.includes('ogea') ||
            normalized.includes('official') ||
            normalized.includes('external edu') ||
            normalized.includes('external education')
        ) return 'Official Leave';
        return 'Casual Leave';
    };

    const getLeaveDurationHours = (leave) => {
        if (!leave?.fromDate || !leave?.fromTime) return 0;
        const start = new Date(`${leave.fromDate}T${leave.fromTime}`);
        let end = null;

        // A scheduled end takes priority. If it is absent, use the actual return time.
        if (leave.toTime) {
            end = new Date(`${leave.toDate || leave.fromDate}T${leave.toTime}`);
        } else if (leave.returnedAt) {
            end = new Date(leave.returnedAt);
        }

        if (!end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return 0;

        const exclusionIntervals = [];
        const dayCursor = new Date(start);
        dayCursor.setDate(dayCursor.getDate() - 1);
        dayCursor.setHours(0, 0, 0, 0);

        // Do not count the recurring weekly break from Thursday 4:30 PM
        // through Friday 6:30 PM. Deduct only the portion that overlaps.
        while (dayCursor < end) {
            if (dayCursor.getDay() === 4) {
                const breakStart = new Date(dayCursor);
                breakStart.setHours(16, 30, 0, 0);
                const breakEnd = new Date(dayCursor);
                breakEnd.setDate(breakEnd.getDate() + 1);
                breakEnd.setHours(18, 30, 0, 0);

                exclusionIntervals.push([breakStart.getTime(), breakEnd.getTime()]);
            }
            dayCursor.setDate(dayCursor.getDate() + 1);
        }

        // Official leave periods for 2026. These are merged with the weekly
        // break below so the same hours are never deducted more than once.
        [
            ['2026-09-29T15:20:00', '2026-10-03T18:00:00'],
            ['2026-10-20T15:20:00', '2026-10-23T18:00:00'],
            ['2026-12-03T15:20:00', '2026-12-06T18:00:00']
        ].forEach(([officialStart, officialEnd]) => {
            exclusionIntervals.push([
                new Date(officialStart).getTime(),
                new Date(officialEnd).getTime()
            ]);
        });

        const overlappingIntervals = exclusionIntervals
            .map(([intervalStart, intervalEnd]) => [
                Math.max(start.getTime(), intervalStart),
                Math.min(end.getTime(), intervalEnd)
            ])
            .filter(([intervalStart, intervalEnd]) => intervalEnd > intervalStart)
            .sort((a, b) => a[0] - b[0]);

        const mergedIntervals = [];
        overlappingIntervals.forEach(([intervalStart, intervalEnd]) => {
            const previous = mergedIntervals[mergedIntervals.length - 1];
            if (!previous || intervalStart > previous[1]) {
                mergedIntervals.push([intervalStart, intervalEnd]);
            } else {
                previous[1] = Math.max(previous[1], intervalEnd);
            }
        });
        const excludedMilliseconds = mergedIntervals.reduce(
            (sum, [intervalStart, intervalEnd]) => sum + (intervalEnd - intervalStart),
            0
        );

        const countedMilliseconds = (end.getTime() - start.getTime()) - excludedMilliseconds;
        return Math.max(0, countedMilliseconds / (1000 * 60 * 60));
    };

    const getRoundedLeaveDays = (hours) => {
        const days = (Number(hours) || 0) / 24;
        return Math.round((days + Number.EPSILON) * 2) / 2;
    };

    const formatLeaveDays = (hours) => {
        const roundedHalfDays = getRoundedLeaveDays(hours);
        const wholeDays = Math.floor(roundedHalfDays);
        const hasHalfDay = roundedHalfDays - wholeDays === 0.5;

        if (!hasHalfDay) return String(wholeDays);
        return wholeDays > 0 ? `${wholeDays} 1/2` : '1/2';
    };

    const getLeaveLimitForClass = (classNum) => {
        const numericClass = Number(classNum);
        if (numericClass >= 1 && numericClass <= 5) return 6;
        if (numericClass === 6 || numericClass === 7) return 7;
        if (numericClass >= 8 && numericClass <= 10) return 8;
        return null;
    };

    const handleExportLeaveDaysPDF = () => {
        try {
            setExportingLeaveDaysPdf(true);

            const students = new Map();
            leaves.forEach((leave) => {
                const st = leave.studentId;
                if (!st) return;
                const hours = getLeaveDurationHours(leave);
                if (hours <= 0) return;

                const key = String(st._id || `${st.ADNO || ''}-${st.CLASS || ''}-${st['FULL NAME'] || ''}`);
                if (!students.has(key)) {
                    students.set(key, {
                        classNum: st.CLASS ?? '-',
                        sl: Number(st.SL) || 0,
                        adno: st.ADNO ?? '-',
                        name: st['FULL NAME'] || st['SHORT NAME'] || '-',
                        hours: Object.fromEntries(LEAVE_DAY_REASON_COLUMNS.map(reason => [reason, 0])),
                        totalHours: 0
                    });
                }

                const row = students.get(key);
                const category = getLeaveReasonCategory(leave.reason);
                row.hours[category] += hours;
                row.totalHours += hours;
            });

            const byClass = {};
            [...students.values()]
                .sort((a, b) => {
                    const classDiff = (Number(a.classNum) || 0) - (Number(b.classNum) || 0);
                    if (classDiff !== 0) return classDiff;
                    if (a.sl !== b.sl) return a.sl - b.sl;
                    return String(a.name).localeCompare(String(b.name));
                })
                .forEach((row) => {
                    const cls = String(row.classNum);
                    if (!byClass[cls]) byClass[cls] = [];
                    byClass[cls].push(row);
                });

            const classKeys = Object.keys(byClass).sort((a, b) => (Number(a) || 0) - (Number(b) || 0));
            if (classKeys.length === 0) {
                alert('No leave records with a valid start and end time were found.');
                return;
            }

            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const generatedOn = `${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

            doc.setFillColor(10, 132, 198);
            doc.rect(0, 0, 210, 24, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(255, 255, 255);
            doc.text('LEAVE DAYS REPORT', 10, 10);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(225, 240, 255);
            doc.text(`Academic Session: ${selectedYearName}   |   Generated On: ${generatedOn}`, 10, 17);

            let currentY = 29;

            classKeys.forEach((cls) => {
                const classStudents = byClass[cls];
                const totals = Object.fromEntries(LEAVE_DAY_REASON_COLUMNS.map(reason => [reason, 0]));
                classStudents.forEach((studentRow) => {
                    LEAVE_DAY_REASON_COLUMNS.forEach(reason => { totals[reason] += studentRow.hours[reason]; });
                });
                const activeReasonColumns = LEAVE_DAY_REASON_COLUMNS.filter(reason => totals[reason] > 0);
                const classTotalHours = classStudents.reduce((sum, studentRow) => sum + studentRow.totalHours, 0);
                const leaveLimit = getLeaveLimitForClass(cls);

                const rows = classStudents.map((studentRow, index) => {
                    return [
                        index + 1,
                        studentRow.adno,
                        studentRow.name,
                        ...activeReasonColumns.map(reason => formatLeaveDays(studentRow.hours[reason])),
                        formatLeaveDays(studentRow.totalHours)
                    ];
                });

                if (currentY > 266) {
                    doc.addPage();
                    currentY = 10;
                }

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9);
                doc.setTextColor(30, 41, 59);
                doc.text(`Class ${cls}${leaveLimit ? `  |  Maximum allowed: ${leaveLimit} days` : ''}`, 10, currentY);

                autoTable(doc, {
                    startY: currentY + 2,
                    head: [['#', 'AD No', 'Student Name', ...activeReasonColumns, 'Total Days']],
                    body: rows,
                    foot: [[
                        '', '', `Class ${cls} Total`,
                        ...activeReasonColumns.map(reason => formatLeaveDays(totals[reason])),
                        formatLeaveDays(classTotalHours)
                    ]],
                    theme: 'grid',
                    headStyles: { fillColor: [10, 132, 198], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 6.5, halign: 'center', cellPadding: 1.2 },
                    bodyStyles: { fontSize: 6.5, textColor: [51, 65, 85], halign: 'center', cellPadding: 1.1 },
                    footStyles: { fillColor: [226, 232, 240], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 6.5, halign: 'center', cellPadding: 1.2 },
                    columnStyles: {
                        0: { cellWidth: 8 },
                        1: { cellWidth: 17 },
                        2: { cellWidth: 'auto', halign: 'left' },
                        [activeReasonColumns.length + 3]: { fontStyle: 'bold' }
                    },
                    alternateRowStyles: { fillColor: [248, 250, 252] },
                    margin: { left: 10, right: 10, bottom: 12 },
                    rowPageBreak: 'avoid',
                    didParseCell: (data) => {
                        const totalColumnIndex = activeReasonColumns.length + 3;
                        const studentRow = classStudents[data.row.index];
                        if (
                            data.section === 'body' &&
                            data.column.index === totalColumnIndex &&
                            leaveLimit !== null &&
                            studentRow &&
                            getRoundedLeaveDays(studentRow.totalHours) > leaveLimit
                        ) {
                            data.cell.styles.textColor = [220, 38, 38];
                            data.cell.styles.fontStyle = 'bold';
                        }
                    }
                });

                currentY = doc.lastAutoTable.finalY + 6;
            });

            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setTextColor(148, 163, 184);
                doc.text(`Leave Days Report | Page ${i} of ${pageCount} | Generated by StudentAdmin`, 105, 291, { align: 'center' });
            }

            const cleanSessionName = selectedYearName.replace(/[^a-zA-Z0-9]/g, '_');
            doc.save(`Leave_Days_By_Reason_${cleanSessionName}_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (err) {
            console.error('Error exporting leave-days PDF:', err);
            alert('Failed to export Leave Days by Reason PDF. Please try again.');
        } finally {
            setExportingLeaveDaysPdf(false);
        }
    };

    // ----------------------------------------------------
    // MEDICAL LEAVE PDF (per student, current academic year)
    // ----------------------------------------------------
    const MEDICAL_LIMIT = 7;

    const evaluateMedicalMultiplier = (value) => {
        if (typeof value === 'number') return value;
        const text = String(value ?? '').trim();
        if (!text) return 0;
        if (text.includes('/')) {
            const [numerator, denominator] = text.split('/').map(Number);
            return Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0
                ? numerator / denominator
                : 0;
        }
        const parsed = Number(text);
        return Number.isFinite(parsed) ? parsed : 0;
    };

    const formatMedicalCount = (value) => {
        const number = Number(value) || 0;
        const whole = Math.floor(number);
        const decimal = number - whole;
        let bestNumerator = 0;
        let bestDenominator = 1;
        let smallestDifference = 1;

        for (let denominator = 2; denominator <= 12; denominator++) {
            const numerator = Math.round(decimal * denominator);
            const difference = Math.abs(decimal - numerator / denominator);
            if (difference < smallestDifference) {
                smallestDifference = difference;
                bestNumerator = numerator;
                bestDenominator = denominator;
            }
        }

        if (smallestDifference < 0.01) {
            if (bestNumerator === 0) return String(whole);
            if (bestNumerator === bestDenominator) return String(whole + 1);

            const gcd = (a, b) => b ? gcd(b, a % b) : a;
            const divisor = gcd(bestNumerator, bestDenominator);
            const numerator = bestNumerator / divisor;
            const denominator = bestDenominator / divisor;
            return whole === 0 ? `${numerator}/${denominator}` : `${whole} ${numerator}/${denominator}`;
        }

        const rounded = Math.round(number * 100) / 100;
        return rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    };

    const handleExportMedicalPDF = async () => {
        try {
            setExportingMedicalPdf(true);

            const activeYear = academicYears.find(y => y.isActive);
            if (!activeYear) {
                alert("No active academic year found.");
                return;
            }

            // Always use the current (active) academic year, regardless of the dropdown
            const today = new Date().toISOString().split('T')[0];
            const [reportRes, settingsRes] = await Promise.all([
                axios.get(`${API_PORT}/report/minus-advanced?fromDate=2020-01-01&toDate=${today}`),
                axios.get(`${API_PORT}/settings`)
            ]);
            const allStudents = Array.isArray(reportRes.data?.results) ? reportRes.data.results : [];
            const templates = Array.isArray(settingsRes.data?.deduction_templates)
                ? settingsRes.data.deduction_templates
                : [];
            const normalTemplate = templates.find(t => t.name?.trim().toLowerCase() === 'normal');
            const multipliers = normalTemplate?.multipliers || {
                Morning: { true: '1', active: true },
                Afternoon: { true: '1', active: true },
                Night: { true: '1', active: true },
                Period: { true: '1', active: true },
                Jamath: { true: '1', active: true },
                Quiraath: { true: '1', active: true },
                Weekend: { true: '1/6', active: true }
            };

            const weightedMedicalCount = (student) => {
                let total = 0;
                const addCounters = (data, baseMultiplier) => {
                    if (!data) return;
                    const weekendMultiplier = multipliers.Weekend?.active
                        ? evaluateMedicalMultiplier(multipliers.Weekend.true)
                        : baseMultiplier;
                    total += (data.medicalHomeAbsentOnLeaveTrue || 0) * baseMultiplier;
                    total += (data.weekendMedicalHomeAbsentOnLeaveTrue || 0) * weekendMultiplier;
                };

                ['Morning', 'Afternoon', 'Night', 'Jamath', 'Quiraath'].forEach(type => {
                    if (multipliers[type]?.active) {
                        addCounters(student.groupedAttendance?.[type], evaluateMedicalMultiplier(multipliers[type].true));
                    }
                });
                if (multipliers.Period?.active) {
                    const periods = student.groupedAttendance?.Period?.periods || {};
                    const periodMultiplier = evaluateMedicalMultiplier(multipliers.Period.true);
                    Object.values(periods).forEach(period => addCounters(period, periodMultiplier));
                }
                return total;
            };

            const sortedStudents = [...allStudents].sort((a, b) => {
                const ca = Number(a.class) || 0;
                const cb = Number(b.class) || 0;
                if (ca !== cb) return ca - cb;
                return (Number(a.SL) || 0) - (Number(b.SL) || 0);
            });

            // Group students by class (one page per class)
            const byClass = {};
            sortedStudents.forEach(s => {
                const cls = s.class ?? '-';
                if (!byClass[cls]) byClass[cls] = [];
                byClass[cls].push(s);
            });
            const classKeys = Object.keys(byClass).sort((a, b) => (Number(a) || 0) - (Number(b) || 0));

            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const generatedOn = `${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

            if (classKeys.length === 0) classKeys.push(null);

            classKeys.forEach((cls, pageIdx) => {
                if (pageIdx > 0) doc.addPage();

                const classStudents = cls === null ? [] : byClass[cls];
                const rows = classStudents.map((s, idx) => [
                    idx + 1,
                    s.ad ?? '-',
                    s.nameOfStd || '-',
                    weightedMedicalCount(s)
                ]);
                const overLimitCount = rows.filter(r => r[3] > MEDICAL_LIMIT).length;

                doc.setFillColor(10, 132, 198);
                doc.rect(0, 0, 210, 26, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(16);
                doc.setTextColor(255, 255, 255);
                doc.text(cls === null ? 'MEDICAL LEAVE REPORT' : `MEDICAL LEAVE REPORT - CLASS ${cls}`, 14, 12);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(225, 240, 255);
                doc.text(`Academic Session: ${activeYear.name}   |   Generated On: ${generatedOn}`, 14, 19);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8.5);
                doc.setTextColor(71, 85, 105);
                doc.text(`Medical (Home) absent sessions, weighted by the Settings "Normal" deduction template. Counts above ${MEDICAL_LIMIT} are red (${overLimitCount} student${overLimitCount === 1 ? '' : 's'}).`, 14, 33);

                autoTable(doc, {
                    startY: 37,
                    head: [['#', 'AD No', 'Student Name', 'Medical Leaves']],
                    body: rows.length > 0 ? rows.map(row => [...row.slice(0, 3), formatMedicalCount(row[3])]) : [['-', '-', 'No students found', '0']],
                    theme: 'grid',
                    headStyles: {
                        fillColor: [10, 132, 198],
                        textColor: [255, 255, 255],
                        fontStyle: 'bold',
                        fontSize: 8,
                        halign: 'center'
                    },
                    bodyStyles: { fontSize: 8, textColor: [51, 65, 85] },
                    columnStyles: {
                        0: { halign: 'center', cellWidth: 10 },
                        1: { halign: 'center', cellWidth: 18 },
                        2: { cellWidth: 'auto' },
                        3: { halign: 'center', cellWidth: 30, fontStyle: 'bold' }
                    },
                    alternateRowStyles: { fillColor: [248, 250, 252] },
                    margin: { left: 14, right: 14 },
                    didParseCell: (data) => {
                        const numericCount = rows[data.row.index]?.[3] || 0;
                        if (data.section === 'body' && data.column.index === 3 && numericCount > MEDICAL_LIMIT) {
                            data.cell.styles.textColor = [220, 38, 38];
                            data.cell.styles.fontStyle = 'bold';
                        }
                    }
                });
            });

            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setTextColor(148, 163, 184);
                doc.text(
                    `Medical Leave Report • Page ${i} of ${pageCount} • Generated by StudentAdmin`,
                    105,
                    290,
                    { align: 'center' }
                );
            }

            const cleanSessionName = String(activeYear.name || 'Session').replace(/[^a-zA-Z0-9]/g, '_');
            doc.save(`Medical_Leave_Report_${cleanSessionName}_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (err) {
            console.error("Error exporting medical leave PDF:", err);
            alert("Failed to export Medical Leave PDF. Please try again.");
        } finally {
            setExportingMedicalPdf(false);
        }
    };

    // ----------------------------------------------------
    // ATTENDANCE SESSIONS PDF (per class, current academic year)
    // ----------------------------------------------------
    const handleExportSessionsPDF = async () => {
        try {
            setExportingSessionsPdf(true);

            const activeYear = academicYears.find(y => y.isActive);
            if (!activeYear) {
                alert("No active academic year found.");
                return;
            }

            const res = await axios.get(`${API_PORT}/report/session-counts?academicYearId=${activeYear._id}`);
            const classes = Array.isArray(res.data?.classes) ? res.data.classes : [];
            const yearName = res.data?.academicYearName || activeYear.name;

            const rows = classes.map((c, idx) => [
                idx + 1,
                `Class ${c.classNumber}`,
                c.Morning,
                c.Afternoon,
                c.Night,
                c.total
            ]);
            const totals = classes.reduce((acc, c) => ({
                Morning: acc.Morning + c.Morning,
                Afternoon: acc.Afternoon + c.Afternoon,
                Night: acc.Night + c.Night,
                total: acc.total + c.total
            }), { Morning: 0, Afternoon: 0, Night: 0, total: 0 });

            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

            doc.setFillColor(10, 132, 198);
            doc.rect(0, 0, 210, 26, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor(255, 255, 255);
            doc.text('ATTENDANCE SESSIONS REPORT', 14, 12);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(225, 240, 255);
            doc.text(`Academic Session: ${yearName}   |   Generated On: ${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 14, 19);

            doc.setFontSize(8.5);
            doc.setTextColor(71, 85, 105);
            const startLabel = res.data?.sessionStart
                ? new Date(`${res.data.sessionStart}T00:00:00`).toLocaleDateString('en-GB')
                : '-';
            doc.text(`Session start: ${startLabel}.  Sessions = number of days attendance was taken for each class at each time.`, 14, 33);

            autoTable(doc, {
                startY: 37,
                head: [['#', 'Class', 'Morning', 'Afternoon', 'Night', 'Total']],
                body: rows.length > 0 ? rows : [['-', 'No data', '0', '0', '0', '0']],
                foot: rows.length > 0 ? [['', 'All Classes', totals.Morning, totals.Afternoon, totals.Night, totals.total]] : undefined,
                theme: 'grid',
                headStyles: {
                    fillColor: [10, 132, 198],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    fontSize: 9,
                    halign: 'center'
                },
                footStyles: {
                    fillColor: [241, 245, 249],
                    textColor: [15, 23, 42],
                    fontStyle: 'bold',
                    fontSize: 9,
                    halign: 'center'
                },
                bodyStyles: { fontSize: 9, textColor: [51, 65, 85], halign: 'center' },
                columnStyles: {
                    0: { cellWidth: 12 },
                    1: { fontStyle: 'bold', halign: 'left' },
                    5: { fontStyle: 'bold' }
                },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                margin: { left: 14, right: 14 }
            });

            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setTextColor(148, 163, 184);
                doc.text(
                    `Attendance Sessions Report • Page ${i} of ${pageCount} • Generated by StudentAdmin`,
                    105,
                    290,
                    { align: 'center' }
                );
            }

            const cleanSessionName = String(yearName || 'Session').replace(/[^a-zA-Z0-9]/g, '_');
            doc.save(`Attendance_Sessions_${cleanSessionName}_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (err) {
            console.error("Error exporting attendance sessions PDF:", err);
            alert("Failed to export Attendance Sessions PDF. Please try again.");
        } finally {
            setExportingSessionsPdf(false);
        }
    };

    if (loading) {
        return <PortalSkeleton hasBanner={false} />;
    }

    const hasActiveYear = academicYears.some(y => y.isActive);

    const btnPrimary = "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors";
    const btnSecondary = "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-sm font-medium transition-colors";
    const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500";
    const sectionCls = "bg-white rounded-xl border border-slate-200";
    const thCls = "py-2.5 px-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide";
    const tdCls = "py-2.5 px-4 text-sm text-slate-700";

    const statusStyles = {
        returned: 'text-emerald-700 bg-emerald-50',
        active: 'text-amber-700 bg-amber-50',
        late: 'text-rose-700 bg-rose-50',
        pending: 'text-slate-600 bg-slate-100',
        scheduled: 'text-blue-700 bg-blue-50'
    };

    const Stat = ({ label, value, note }) => (
        <div className="bg-white px-5 py-4 min-w-0">
            <div className="text-xs font-medium text-slate-500">{label}</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 truncate" title={String(value)}>{value}</div>
            {note && <div className="mt-0.5 text-xs text-slate-500">{note}</div>}
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto px-1 pb-16 space-y-6">

            {/* Page header */}
            <div>
                <h1 className="text-2xl font-semibold text-slate-900">Controls</h1>
                <p className="mt-1 text-sm text-slate-500">Zehnuth points and leave reports for StudentAdmin.</p>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200 flex gap-6">
                {[
                    { id: 'zehnuth', label: 'Zehnuth Points' },
                    { id: 'leave', label: 'Leave Reports' }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`-mb-px pb-3 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab.id
                                ? 'border-slate-900 text-slate-900'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ============================ ZEHNUTH ============================ */}
            {activeTab === 'zehnuth' && (
                <div className="space-y-6">

                    {/* Toolbar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-sm text-slate-500">Approved points by class.</p>
                        <div className="flex gap-2">
                            <button onClick={handleCopy} disabled={classWiseData.length === 0} className={btnSecondary}>
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? 'Copied' : 'Copy data'}
                            </button>
                            <button onClick={handleRefreshZehnuth} disabled={refreshingZehnuth} className={btnSecondary}>
                                <RefreshCw size={16} className={refreshingZehnuth ? 'animate-spin' : ''} />
                                Refresh
                            </button>
                        </div>
                    </div>

                    {/* Month filter */}
                    <div className={`${sectionCls} p-4`}>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-slate-800">Months</span>
                            {selectedMonths.length > 0 && (
                                <button onClick={clearMonthFilters} className="text-sm text-slate-500 hover:text-slate-900">
                                    Clear ({selectedMonths.length})
                                </button>
                            )}
                        </div>
                        {availableMonths.length === 0 ? (
                            <p className="text-sm text-slate-500">No approved points yet.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={clearMonthFilters}
                                    className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                                        selectedMonths.length === 0
                                            ? 'bg-slate-900 border-slate-900 text-white'
                                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    All months
                                </button>
                                {availableMonths.map(({ key, label }) => {
                                    const isSelected = selectedMonths.includes(key);
                                    return (
                                        <button
                                            key={key}
                                            onClick={() => toggleMonth(key)}
                                            className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                                                isSelected
                                                    ? 'bg-slate-900 border-slate-900 text-white'
                                                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                        <Stat label="Top class" value={zehnuthStats.topClass} />
                        <Stat label="Total points" value={zehnuthStats.totalApprovedPoints} />
                        <Stat label="Submissions" value={zehnuthStats.totalSubmissions} />
                    </div>

                    {/* Class ranking table */}
                    <div className={`${sectionCls} overflow-hidden`}>
                        <div className="px-4 py-3 border-b border-slate-200">
                            <h2 className="text-sm font-semibold text-slate-900">Class ranking</h2>
                        </div>
                        {classWiseData.length === 0 ? (
                            <p className="px-4 py-10 text-center text-sm text-slate-500">No approved points for the selected months.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className={`${thCls} w-16`}>Rank</th>
                                            <th className={thCls}>Class</th>
                                            <th className={`${thCls} text-right`}>Points</th>
                                            <th className={`${thCls} text-right`}>Students</th>
                                            <th className={`${thCls} text-right`}>Submissions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {classWiseData.map((item, index) => (
                                            <tr key={item.classNum} className="hover:bg-slate-50">
                                                <td className={`${tdCls} text-slate-500`}>{index + 1}</td>
                                                <td className={`${tdCls} font-medium text-slate-900`}>Class {item.classNum}</td>
                                                <td className={`${tdCls} text-right font-semibold text-slate-900`}>{item.totalPoints}</td>
                                                <td className={`${tdCls} text-right`}>{item.uniqueStudentsCount}</td>
                                                <td className={`${tdCls} text-right`}>{item.submissionsCount}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ============================ LEAVE ============================ */}
            {activeTab === 'leave' && (
                <div className="space-y-6">

                    {/* Session selector + refresh */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <label className="block w-full sm:w-72">
                            <span className="block text-xs font-medium text-slate-500 mb-1">Academic session</span>
                            <select
                                value={selectedYearId}
                                onChange={(e) => handleYearChange(e.target.value)}
                                className={inputCls}
                            >
                                <option value="all">All sessions</option>
                                {academicYears.map(y => (
                                    <option key={y._id} value={y._id}>
                                        {y.name}{y.isActive ? ' (current)' : ''}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button onClick={handleRefreshLeaves} disabled={refreshingLeaves || leaveLoading} className={btnSecondary}>
                            <RefreshCw size={16} className={refreshingLeaves || leaveLoading ? 'animate-spin' : ''} />
                            Refresh
                        </button>
                    </div>

                    {/* PDF reports */}
                    <div className={sectionCls}>
                        <div className="px-4 py-3 border-b border-slate-200">
                            <h2 className="text-sm font-semibold text-slate-900">Download reports</h2>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {[
                                {
                                    title: 'Leave summary',
                                    desc: `Class-wise leaves and top 10 reasons for ${selectedYearName}.`,
                                    onClick: handleExportPDF,
                                    busy: exportingPdf,
                                    disabled: exportingPdf || leaves.length === 0
                                },
                                {
                                    title: 'Leave days report',
                                    desc: `Class-wise Medical, Official and Casual leave days with class-specific limits for ${selectedYearName}.`,
                                    onClick: handleExportLeaveDaysPDF,
                                    busy: exportingLeaveDaysPdf,
                                    disabled: exportingLeaveDaysPdf || leaves.length === 0
                                },
                                {
                                    title: 'Medical leave per student',
                                    desc: 'Medical (Home) leaves for each student in the current session. Counts above 7 are marked red.',
                                    onClick: handleExportMedicalPDF,
                                    busy: exportingMedicalPdf,
                                    disabled: exportingMedicalPdf || !hasActiveYear
                                },
                                {
                                    title: 'Attendance sessions per class',
                                    desc: 'Morning, afternoon and night sessions taken by each class in the current session.',
                                    onClick: handleExportSessionsPDF,
                                    busy: exportingSessionsPdf,
                                    disabled: exportingSessionsPdf || !hasActiveYear
                                }
                            ].map(r => (
                                <div key={r.title} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-medium text-slate-900">{r.title}</div>
                                        <div className="text-sm text-slate-500">{r.desc}</div>
                                    </div>
                                    <button onClick={r.onClick} disabled={r.disabled} className={`${btnPrimary} shrink-0`}>
                                        {r.busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                        {r.busy ? 'Generating…' : 'Download PDF'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {leaveLoading ? (
                        <div className={`${sectionCls} py-16 flex items-center justify-center gap-2 text-sm text-slate-500`}>
                            <Loader2 size={16} className="animate-spin" />
                            Loading leaves…
                        </div>
                    ) : (
                        <>
                            {/* Summary */}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                                <Stat
                                    label="Total leaves"
                                    value={leaveStatsSummary.totalLeaves}
                                    note={`${leaveStatsSummary.uniqueStudentsCount} students`}
                                />
                                <Stat
                                    label="Most leaves"
                                    value={leaveStatsSummary.topClass}
                                    note={`${leaveStatsSummary.topClassLeaves} leaves`}
                                />
                                <Stat
                                    label="Top reason"
                                    value={leaveStatsSummary.topReason}
                                    note={`${leaveStatsSummary.topReasonCount} (${leaveStatsSummary.topReasonPct}%)`}
                                />
                                <Stat
                                    label="Returned"
                                    value={leaveStatsSummary.returnedCount}
                                    note={`${leaveStatsSummary.activeCount} on leave or late`}
                                />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                                {/* Class-wise */}
                                <div className={`${sectionCls} overflow-hidden lg:col-span-3`}>
                                    <div className="px-4 py-3 border-b border-slate-200">
                                        <h2 className="text-sm font-semibold text-slate-900">Leaves by class</h2>
                                    </div>
                                    {classWiseLeaves.length === 0 ? (
                                        <p className="px-4 py-10 text-center text-sm text-slate-500">No leaves in {selectedYearName}.</p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className={thCls}>Class</th>
                                                        <th className={`${thCls} text-right`}>Leaves</th>
                                                        <th className={`${thCls} text-right`}>Students</th>
                                                        <th className={`${thCls} text-right`}>On leave</th>
                                                        <th className={thCls}>Top reason</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {classWiseLeaves.map(c => (
                                                        <tr key={c.classNum} className="hover:bg-slate-50">
                                                            <td className={`${tdCls} font-medium text-slate-900`}>Class {c.classNum}</td>
                                                            <td className={`${tdCls} text-right font-semibold text-slate-900`}>{c.totalLeaves}</td>
                                                            <td className={`${tdCls} text-right`}>{c.uniqueStudentsCount}</td>
                                                            <td className={`${tdCls} text-right`}>{c.statusCounts.active + c.statusCounts.late}</td>
                                                            <td className={`${tdCls} text-slate-500`}>{c.topReason}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>

                                {/* Top reasons */}
                                <div className={`${sectionCls} overflow-hidden lg:col-span-2`}>
                                    <div className="px-4 py-3 border-b border-slate-200">
                                        <h2 className="text-sm font-semibold text-slate-900">Top 10 reasons</h2>
                                    </div>
                                    {top10Reasons.length === 0 ? (
                                        <p className="px-4 py-10 text-center text-sm text-slate-500">No reasons recorded.</p>
                                    ) : (
                                        <table className="w-full">
                                            <thead className="bg-slate-50 border-b border-slate-200">
                                                <tr>
                                                    <th className={thCls}>Reason</th>
                                                    <th className={`${thCls} text-right`}>Count</th>
                                                    <th className={`${thCls} text-right`}>Share</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {top10Reasons.map(item => (
                                                    <tr key={item.reason} className="hover:bg-slate-50">
                                                        <td className={`${tdCls} text-slate-900`}>{item.reason}</td>
                                                        <td className={`${tdCls} text-right font-semibold text-slate-900`}>{item.count}</td>
                                                        <td className={`${tdCls} text-right text-slate-500`}>{item.percentage}%</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>

                            {/* Leave records */}
                            <div className={`${sectionCls} overflow-hidden`}>
                                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                                    <h2 className="text-sm font-semibold text-slate-900">Leave records</h2>
                                    <span className="text-sm text-slate-500">{filteredLeaves.length} of {leaves.length}</span>
                                </div>

                                <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-slate-200">
                                    <input
                                        type="text"
                                        value={leaveSearch}
                                        onChange={(e) => setLeaveSearch(e.target.value)}
                                        placeholder="Search name, AD No or reason"
                                        className={inputCls}
                                    />
                                    <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={inputCls}>
                                        <option value="all">All classes</option>
                                        {leaveClassesList.map(cls => (
                                            <option key={cls} value={cls}>Class {cls}</option>
                                        ))}
                                    </select>
                                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls}>
                                        <option value="all">All statuses</option>
                                        <option value="returned">Returned</option>
                                        <option value="active">Active</option>
                                        <option value="late">Late</option>
                                        <option value="scheduled">Scheduled</option>
                                        <option value="pending">Pending</option>
                                    </select>
                                </div>

                                {filteredLeaves.length === 0 ? (
                                    <p className="px-4 py-10 text-center text-sm text-slate-500">No records match these filters.</p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead className="bg-slate-50 border-b border-slate-200">
                                                <tr>
                                                    <th className={thCls}>Student</th>
                                                    <th className={thCls}>Class</th>
                                                    <th className={thCls}>Reason</th>
                                                    <th className={thCls}>From</th>
                                                    <th className={thCls}>To</th>
                                                    <th className={thCls}>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {filteredLeaves.slice(0, 50).map(l => {
                                                    const st = l.studentId;
                                                    const name = st ? (st["SHORT NAME"] || st["FULL NAME"] || 'Student') : 'Unknown';
                                                    const stStatus = String(l.status || 'scheduled').toLowerCase();
                                                    return (
                                                        <tr key={l._id} className="hover:bg-slate-50">
                                                            <td className={tdCls}>
                                                                <div className="font-medium text-slate-900">{name}</div>
                                                                <div className="text-xs text-slate-500">AD No {st?.ADNO || '-'}</div>
                                                            </td>
                                                            <td className={tdCls}>{st?.CLASS ?? '-'}</td>
                                                            <td className={tdCls}>
                                                                {l.reason || '-'}
                                                                {l.disease && <div className="text-xs text-slate-500">{l.disease}</div>}
                                                            </td>
                                                            <td className={`${tdCls} whitespace-nowrap`}>
                                                                {l.fromDate}
                                                                {l.fromTime && <span className="text-slate-500"> · {l.fromTime}</span>}
                                                            </td>
                                                            <td className={`${tdCls} whitespace-nowrap`}>
                                                                {l.toDate || '-'}
                                                                {l.toTime && <span className="text-slate-500"> · {l.toTime}</span>}
                                                            </td>
                                                            <td className={tdCls}>
                                                                <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${statusStyles[stStatus] || statusStyles.scheduled}`}>
                                                                    {stStatus}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                        {filteredLeaves.length > 50 && (
                                            <div className="px-4 py-2.5 text-center text-sm text-slate-500 border-t border-slate-200">
                                                Showing first 50 of {filteredLeaves.length}. Use the filters to narrow down.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
