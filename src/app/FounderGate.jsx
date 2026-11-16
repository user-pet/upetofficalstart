import React from 'react';
import { isFirebaseFounder } from '../shared/firebaseClaims.js';

export const isApprovedFounder = isFirebaseFounder;

export default function FounderGate({ user, children }) {
  return isApprovedFounder(user) ? children : null;
}
