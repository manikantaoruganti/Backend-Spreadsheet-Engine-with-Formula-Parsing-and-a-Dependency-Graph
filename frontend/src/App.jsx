import React from 'react';
import { Routes, Route } from 'react-router-dom';

import Shell from './components/layout/Shell';
import Overview from './pages/Overview';
import Policies from './pages/Policies';
import PolicyDetail from './pages/PolicyDetail';
import PolicyBuilder from './pages/PolicyBuilder';
import EvaluateCase from './pages/EvaluateCase';
import Decisions from './pages/Decisions';
import DecisionDetail from './pages/DecisionDetail';
import DependencyGraph from './pages/DependencyGraph';
import PolicySimulator from './pages/PolicySimulator';
import Audit from './pages/Audit';
import System from './pages/System';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/policies" element={<Policies />} />
        <Route path="/policies/:policyId" element={<PolicyDetail />} />
        <Route path="/policies/:policyId/builder" element={<PolicyBuilder />} />
        <Route path="/policies/:policyId/graph" element={<DependencyGraph />} />
        <Route path="/evaluate" element={<EvaluateCase />} />
        <Route path="/decisions" element={<Decisions />} />
        <Route path="/decisions/:decisionId" element={<DecisionDetail />} />
        <Route path="/decisions/:decisionId/explanation" element={<DecisionDetail />} />
        <Route path="/simulator" element={<PolicySimulator />} />
        <Route path="/audit" element={<Audit />} />
        <Route path="/system" element={<System />} />
      </Routes>
    </Shell>
  );
}
