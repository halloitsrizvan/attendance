"use client";

import React, { useState } from 'react';
import { useNavigationRouter as useRouter } from '@/components/navigation/NavigationProvider';
import axios from 'axios';
import { Hash, Lock, ArrowRight, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { API_PORT } from '@/Constants';
import Link from 'next/link';
import '@/components/landing/landing.css';
import { fontVars } from '@/components/landing/fonts';
import SkyScene from '@/components/landing/art/SkyScene';
import CampusScene from '@/components/landing/art/CampusScene';
import { BrandMark } from '@/components/landing/art/Brand';
import { Sparkle, BrushUnderline } from '@/components/landing/art/Icons';

const getSafeLocalStorage = () => typeof window !== 'undefined' ? localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function StudentLogin() {
    const navigate = useRouter();
    const [loginErr, setLoginerr] = useState(null);
    const [load, setLoad] = useState(false);
    const [ad, setAd] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleSumbit = async (e) => {
        e.preventDefault();
        setLoad(true);
        setLoginerr(null);
        try {
            const res = await axios.post(`${API_PORT}/students/login`, { ADNO: ad, Password: password });
            const { token, student } = res.data || {};

            if (token && student) {
                getSafeLocalStorage().setItem('studentToken', token);
                getSafeLocalStorage().setItem('studentData', JSON.stringify(student));
                window.dispatchEvent(new Event('storage'));
                navigate.push('/students-portal');
            } else {
                setLoginerr('Authentication failed. No student data received.');
            }
        } catch (err) {
            const message = err?.response?.data?.error || 'Invalid AD Number or password';
            setLoginerr(message);
        } finally {
            setLoad(false);
        }
    };

    return (
        <div className={`lp ${fontVars}`}>
            <header className="lp-nav">
                <Link href="/students-portal" className="lp-brand" aria-label="Darul Irfan Student Portal home">
                    <BrandMark />
                    <span className="lp-brand-text">
                        <strong className="lp-display">DARUL IRFAN</strong>
                        <span className="lp-brush">Student Portal</span>
                    </span>
                </Link>
                <Link href="/students-portal" className="lp-btn lp-btn-ghost lp-login-back">Home</Link>
            </header>

            <main className="lp-hero lp-login" aria-labelledby="lp-login-title">
                <SkyScene className="lp-scene" />

                <div className="lp-login-wrap">
                    <div className="lp-login-head">
                        <span className="lp-kicker">Darul Irfan Islamic Academy</span>
                        <h1 id="lp-login-title" className="lp-title lp-display">Welcome <em>back</em></h1>
                        <BrushUnderline />
                    </div>

                    <div className="lp-login-card">
                        <div className="lp-login-spark"><Sparkle color="#e5532a" /></div>
                        <p className="lp-eyebrow lp-hand"><Sparkle /> Student login</p>

                        <form onSubmit={handleSumbit} noValidate={false}>
                            {loginErr && (
                                <div className="lp-login-error" role="alert">
                                    <AlertCircle size={16} />
                                    <span>{loginErr}</span>
                                </div>
                            )}

                            <label className="lp-field">
                                <span className="lp-field-label">Admission Number (ADNO)</span>
                                <span className="lp-field-box">
                                    <Hash size={18} className="lp-field-ic" />
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        value={ad}
                                        onChange={(e) => setAd(e.target.value)}
                                        placeholder="Enter your AD Number"
                                        autoComplete="username"
                                        required
                                    />
                                </span>
                            </label>

                            <label className="lp-field">
                                <span className="lp-field-label">Portal Password</span>
                                <span className="lp-field-box">
                                    <Lock size={18} className="lp-field-ic" />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="lp-field-eye"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </span>
                            </label>

                            <button type="submit" disabled={load} className="lp-btn lp-btn-primary lp-login-submit">
                                {load ? (
                                    <Loader2 size={20} className="animate-spin" />
                                ) : (
                                    <>
                                        <span>Open My Portal</span>
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="lp-ground" aria-hidden="true" />
                <CampusScene className="lp-campus" />
            </main>
        </div>
    );
}

export default StudentLogin;
