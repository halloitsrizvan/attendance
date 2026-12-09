"use client";

import React from 'react';
import LeaveDocumentation, { getMedicalDocsOnly, getProgramDocsOnly, getAllDocs } from '@/components/leave/LeaveDocumentation';
import AuthGuard from '@/components/auth/AuthGuard';

export { getMedicalDocsOnly, getProgramDocsOnly, getAllDocs };

const LeaveDocsPage = () => {
    return <AuthGuard roles={["super_admin"]}><LeaveDocumentation defaultTab="all" /></AuthGuard>;
};

export default LeaveDocsPage;
