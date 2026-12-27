/**
 * ============================================================================
 * SECTION: SERVER FIREBASE ADMIN TOKEN VERIFIER
 * FILE:    src/lib/firebase-admin.ts
 * PURPOSE: Verifies Firebase ID tokens cryptographically over Google's public certs with zero IAM needed.
 * API/ENV: Static import of firebase-applet-config.json (projectId only).
 * EDIT:    Keep static JSON import (never use fs/require in ESM mode).
 * ============================================================================
 */
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });

export const adminAuth = getAuth(adminApp);
