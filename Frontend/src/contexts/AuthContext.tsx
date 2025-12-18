'use client';

import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import { auth } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';

type StoredCreds = {
	exchange: string;
	apiKey: string;
	apiSecret: string;
};

type AuthContextValue = {
	isAuthenticated: boolean;
	creds: StoredCreds | null;
	saveCreds: (creds: StoredCreds, masterPassword: string) => void;
	logout: () => Promise<void>;
	user: { email: string | null } | null;
	register: (email: string, password: string) => Promise<void>;
	login: (email: string, password: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'algocrypto.creds.v1';

function encrypt(creds: StoredCreds, pass: string): string {
	return CryptoJS.AES.encrypt(JSON.stringify(creds), pass).toString();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [creds, setCreds] = useState<StoredCreds | null>(null);
	const [user, setUser] = useState<User | null>(null);

	useEffect(() => {
		const unsub = onAuthStateChanged(auth, (u) => {
			setUser(u);
		});
		return () => unsub();
	}, []);

	const value = useMemo<AuthContextValue>(() => ({
		isAuthenticated: !!creds || !!user,
		creds,
		user: user ? { email: user.email } : null,
		saveCreds: (c, masterPassword) => {
			const enc = encrypt(c, masterPassword);
			localStorage.setItem(STORAGE_KEY, enc);
			setCreds(c);
		},
		logout: async () => {
			await signOut(auth);
			setCreds(null);
		},
		register: async (email: string, password: string) => {
			await createUserWithEmailAndPassword(auth, email, password);
		},
		login: async (email: string, password: string) => {
			await signInWithEmailAndPassword(auth, email, password);
		}
	}), [creds, user]);

	return (
		<AuthContext.Provider value={value}>{children}</AuthContext.Provider>
	);
};

export function useAuth(): AuthContextValue {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error('useAuth must be used within AuthProvider');
	return ctx;
}
