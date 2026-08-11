/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Layout, 
  BookOpen, 
  Zap, 
  Layers, 
  Home, 
  Menu, 
  X, 
  ChevronRight, 
  Info, 
  Play, 
  RefreshCw, 
  Cpu,
  ChevronLeft,
  Pause,
  SkipForward,
  SkipBack,
  ArrowUpLeft,
  ArrowUp,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as Algos from './lib/algorithms';

// --- Types ---
type Section = 'home' | 'divide-and-conquer' | 'greedy' | 'dp-others';

interface Algorithm {
  id: string;
  name: string;
  description: string;
  inputFormat: string;
  complexity: {
    theoretical: string;
    space: string;
  };
  category: Section;
}

const formatFinalAnswer = (step?: Algos.Step): string => {
  if (!step) return '-';

  if (step.finalAnswer && step.finalAnswer.trim().length > 0) {
    return step.finalAnswer;
  }

  if (typeof step.foundIndex === 'number') {
    return step.foundIndex >= 0 ? `Found at index ${step.foundIndex}` : 'Not found';
  }

  const state = step.state;
  if (state == null) return '-';

  if (Array.isArray(state)) {
    if (state.length > 0 && Array.isArray(state[0])) {
      return state.map((row: number[]) => `[${row.join(', ')}]`).join(' ');
    }
    return `[${state.join(', ')}]`;
  }

  if (typeof state !== 'object') {
    return String(state);
  }

  const stateRecord = state as Record<string, any>;
  if (stateRecord.finalRes !== undefined) return String(stateRecord.finalRes);
  if (stateRecord.result !== undefined) return String(stateRecord.result);
  if (stateRecord.min !== undefined && stateRecord.max !== undefined) {
    return `Min: ${stateRecord.min}, Max: ${stateRecord.max}`;
  }
  if (Array.isArray(stateRecord.matchIndices)) {
    return stateRecord.matchIndices.length > 0
      ? `Matches at indices: [${stateRecord.matchIndices.join(', ')}]`
      : 'No match found';
  }
  if (stateRecord.totalValue !== undefined) return Number(stateRecord.totalValue).toFixed(2);
  if (stateRecord.totalWeight !== undefined) return String(stateRecord.totalWeight);
  if (stateRecord.totalCost !== undefined) return String(stateRecord.totalCost);
  if (stateRecord.count !== undefined) return String(stateRecord.count);
  if (stateRecord.foundIndex !== undefined) return `Index ${stateRecord.foundIndex}`;
  if (stateRecord.mstEdges !== undefined && stateRecord.totalWeight !== undefined) {
    return `Weight ${stateRecord.totalWeight}`;
  }
  if (stateRecord.selected !== undefined && stateRecord.totalValue !== undefined) {
    return `Total Value ${Number(stateRecord.totalValue).toFixed(2)}`;
  }

  return step.description;
};

const formatEstimatedCount = (value: number): string => {
  if (!Number.isFinite(value) || value < 0) return '-';
  if (value < 1000) return `${Math.round(value)}`;
  if (value < 1000000) return `${Math.round(value).toLocaleString()}`;
  return value.toExponential(2);
};

const getComplexityEstimates = (algoId: string | null, inputData: string, steps: Algos.Step[]) => {
  const tokens = inputData.split(',').map(s => s.trim()).filter(Boolean);
  const numericTokens = tokens.map(Number).filter(value => !Number.isNaN(value));
  const logTerm = (n: number) => Math.log2(Math.max(2, n));
  let time = '-';

  switch (algoId) {
    case 'merge-sort':
    case 'quick-sort':
    case 'fractional-knapsack':
    case 'optimal-merge': {
      const n = Math.max(1, numericTokens.length);
      time = `~${formatEstimatedCount(n * logTerm(n))} ops`;
      break;
    }
    case 'binary-search':
    case 'count-occurrences': {
      const n = Math.max(1, numericTokens.length);
      time = `~${formatEstimatedCount(logTerm(n))} checks`;
      break;
    }
    case 'min-max': {
      const n = Math.max(1, numericTokens.length);
      time = `~${formatEstimatedCount(n)} comparisons`;
      break;
    }
    case 'power': {
      const exponent = Math.max(1, numericTokens[1] ?? 1);
      time = `~${formatEstimatedCount(logTerm(exponent))} recursive steps`;
      break;
    }
    case 'lcs': {
      const [left = '', right = ''] = tokens;
      const m = left.length;
      const n = right.length;
      time = `~${formatEstimatedCount(m * n)} cell fills`;
      break;
    }
    case 'knapsack-01': {
      const itemCount = Math.max(1, Math.floor(numericTokens.length / 2));
      const capacity = Number(steps[0]?.state?.capacity ?? steps[steps.length - 1]?.state?.capacity ?? numericTokens[itemCount] ?? 0);
      const safeCapacity = Math.max(1, Number.isFinite(capacity) ? capacity : 0);
      time = `~${formatEstimatedCount(itemCount * safeCapacity)} states`;
      break;
    }
    case 'matrix-chain': {
      const dimensions = Math.max(1, numericTokens.length - 1);
      time = `~${formatEstimatedCount(Math.pow(dimensions, 3))} ops`;
      break;
    }
    case 'naive-string':
    case 'rabin-karp': {
      const [text = '', pattern = ''] = tokens;
      time = `~${formatEstimatedCount(text.length * pattern.length)} comparisons`;
      break;
    }
    case 'n-queens': {
      const n = Math.max(1, numericTokens[0] ?? 1);
      let factorial = 1;
      for (let i = 2; i <= Math.min(n, 10); i++) factorial *= i;
      time = n > 10 ? `~${formatEstimatedCount(factorial)}+ branches` : `~${formatEstimatedCount(factorial)} branches`;
      break;
    }
    case 'kruskal': {
      const parsedEdges = tokens.map(token => token.trim().split(/\s+/).map(Number));
      const edgeCount = Math.max(1, parsedEdges.length);
      const vertexCount = Math.max(1, Math.max(...parsedEdges.flatMap(edge => edge.slice(0, 2).filter(value => !Number.isNaN(value))), 0) + 1);
      time = `~${formatEstimatedCount(edgeCount * vertexCount)} union-find checks`;
      break;
    }
    case 'prim': {
      const vertexCount = Math.max(1, Math.sqrt(Math.max(1, numericTokens.length)));
      time = `~${formatEstimatedCount(vertexCount * vertexCount)} vertex scans`;
      break;
    }
    default:
      break;
  }

  return { time };
};

// --- Constants ---
const ALGORITHMS: Algorithm[] = [
  // Divide and Conquer
  { 
    id: 'merge-sort', 
    name: 'Merge Sort', 
    category: 'divide-and-conquer', 
    description: 'A recursive sorting algorithm that divides the array into halves, sorts them, and merges them back.', 
    inputFormat: 'Comma-separated numbers (e.g., 5, 2, 9, 1)',
    complexity: { theoretical: 'O(n log n)', space: 'O(n)' } 
  },
  { 
    id: 'quick-sort', 
    name: 'Quick Sort', 
    category: 'divide-and-conquer', 
    description: 'A highly efficient sorting algorithm using a partition strategy around a pivot.', 
    inputFormat: 'Comma-separated numbers (e.g., 5, 2, 9, 1)',
    complexity: { theoretical: 'O(n log n) avg', space: 'O(log n)' } 
  },
  { 
    id: 'binary-search', 
    name: 'Binary Search', 
    category: 'divide-and-conquer', 
    description: 'Finds the position of a target value within a sorted array by repeatedly halving the search interval.', 
    inputFormat: 'Comma-separated sorted numbers (e.g., 1, 2, 5, 9)',
    complexity: { theoretical: 'O(log n)', space: 'O(1)' } 
  },
  { 
    id: 'power', 
    name: 'Power (Exponentiation)', 
    category: 'divide-and-conquer', 
    description: 'Calculates x^n efficiently using the property x^n = (x^(n/2))^2.', 
    inputFormat: 'Base, Exponent (e.g., 2, 10)',
    complexity: { theoretical: 'O(log n)', space: 'O(log n)' } 
  },
  { 
    id: 'min-max', 
    name: 'Min and Max', 
    category: 'divide-and-conquer', 
    description: 'Finds both the minimum and maximum elements in an array simultaneously using fewer comparisons.', 
    inputFormat: 'Comma-separated numbers (e.g., 5, 2, 9, 1)',
    complexity: { theoretical: 'O(n)', space: 'O(log n)' } 
  },
  { 
    id: 'count-occurrences', 
    name: 'Count Occurrences', 
    category: 'divide-and-conquer', 
    description: 'Counts how many times a target element appears in a sorted array using binary search.', 
    inputFormat: 'Comma-separated sorted numbers (e.g., 1, 2, 2, 5)',
    complexity: { theoretical: 'O(log n)', space: 'O(1)' } 
  },

  // Greedy
  { 
    id: 'fractional-knapsack', 
    name: 'Fractional Knapsack', 
    category: 'greedy', 
    description: 'Selects items with maximum value-to-weight ratio to fill a knapsack, allowing fractions of items.', 
    inputFormat: 'Weights then Values (e.g., 10, 20, 30, 60, 100, 120)',
    complexity: { theoretical: 'O(n log n)', space: 'O(1)' } 
  },
  { 
    id: 'kruskal', 
    name: "Kruskal's Algorithm", 
    category: 'greedy', 
    description: 'Finds the Minimum Spanning Tree by sorting all edges and adding them if they do not form a cycle.', 
    inputFormat: 'Edges as "u v w" separated by commas (e.g., 0 1 10, 0 2 6, 1 2 5)',
    complexity: { theoretical: 'O(EV)', space: 'O(V + E)' } 
  },
  { 
    id: 'prim', 
    name: "Prim's Algorithm", 
    category: 'greedy', 
    description: 'Finds the Minimum Spanning Tree by growing the tree one vertex at a time from an initial starting vertex.', 
    inputFormat: 'Adjacency matrix values row by row (e.g., 0, 2, 0, 6, 2, 0, 3, 8, 0, 3, 0, 0, 6, 8, 0, 0)',
    complexity: { theoretical: 'O(V^2)', space: 'O(V^2)' } 
  },
  { 
    id: 'optimal-merge', 
    name: 'Optimal Merge Pattern', 
    category: 'greedy', 
    description: 'Merges multiple sorted files into a single sorted file with minimum total merge cost.', 
    inputFormat: 'Comma-separated file sizes (e.g., 5, 10, 20, 30)',
    complexity: { theoretical: 'O(n^2 log n)', space: 'O(n)' } 
  },

  // DP & Others
  { 
    id: 'lcs', 
    name: 'Longest Common Subsequence', 
    category: 'dp-others', 
    description: 'Finds the longest subsequence present in two sequences in the same relative order.', 
    inputFormat: 'Two strings separated by comma (e.g., ABCDGH, AEDFHR)',
    complexity: { theoretical: 'O(m*n)', space: 'O(m*n)' } 
  },
  { 
    id: 'knapsack-01', 
    name: '0/1 Knapsack Problem', 
    category: 'dp-others', 
    description: 'Selects items to maximize value in a knapsack without exceeding weight capacity, items cannot be split.', 
    inputFormat: 'Weights then Values (e.g., 1, 2, 3, 10, 15, 40)',
    complexity: { theoretical: 'O(n*W)', space: 'O(n*W)' } 
  },
  { 
    id: 'matrix-chain', 
    name: 'Matrix Chain Multiplication', 
    category: 'dp-others', 
    description: 'Finds the most efficient way to multiply a given sequence of matrices.', 
    inputFormat: 'Matrix dimensions (e.g., 10, 20, 30, 40, 30)',
    complexity: { theoretical: 'O(n^3)', space: 'O(n^2)' } 
  },
  { 
    id: 'naive-string', 
    name: 'Naive String Matching', 
    category: 'dp-others', 
    description: 'Checks for a pattern in a text by shifting the pattern one by one.', 
    inputFormat: 'Text, Pattern (e.g., AABAACAADAABAAABAA, AABA)',
    complexity: { theoretical: 'O(n*m)', space: 'O(1)' } 
  },
  { 
    id: 'rabin-karp', 
    name: 'Rabin-Karp Algorithm', 
    category: 'dp-others', 
    description: 'A string-searching algorithm that uses hashing to find any one of a set of pattern strings in a text.', 
    inputFormat: 'Text, Pattern (e.g., GEEKS FOR GEEKS, GEEK)',
    complexity: { theoretical: 'O(n+m) avg', space: 'O(1)' } 
  },
  { 
    id: 'n-queens', 
    name: 'N-Queens Problem', 
    category: 'dp-others', 
    description: 'The problem of placing N chess queens on an N×N chessboard so that no two queens threaten each other.', 
    inputFormat: 'Number of queens (e.g., 4)',
    complexity: { theoretical: 'O(N!)', space: 'O(N)' } 
  },
];

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
        : 'text-slate-600 hover:bg-slate-100'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const AlgorithmCard = ({ algo, onClick }: { algo: Algorithm, onClick: () => void }) => (
  <motion.div
    whileHover={{ y: -5 }}
    onClick={onClick}
    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
  >
    <div className="flex justify-between items-start mb-4">
      <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{algo.name}</h3>
      <ChevronRight size={18} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
    </div>
    <p className="text-slate-500 text-sm mb-4 line-clamp-2">{algo.description}</p>
    <div className="flex items-center space-x-4 text-xs font-mono text-slate-400">
      <div className="flex items-center">
        <Cpu size={12} className="mr-1" />
        {algo.complexity.theoretical}
      </div>
      <div className="flex items-center">
        <Layers size={12} className="mr-1" />
        {algo.complexity.space}
      </div>
    </div>
  </motion.div>
);

const Visualizer = ({ algoId, step }: { algoId: string, step: Algos.Step }) => {
  if (!step) return null;

  // Sorting Visualizer (Bars)
  if (['merge-sort', 'quick-sort', 'binary-search', 'min-max', 'count-occurrences'].includes(algoId)) {
    const array = step.state as number[];
    const maxVal = Math.max(...array, 1);
    
    return (
      <div className="flex items-end justify-center space-x-2 h-64 w-full px-4">
        {array.map((val, idx) => {
          let bgColor = 'bg-slate-200';
          if (step.highlightIndices?.includes(idx)) bgColor = 'bg-indigo-400';
          if (step.comparingIndices?.includes(idx)) bgColor = 'bg-amber-400';
          if (step.swappingIndices?.includes(idx)) bgColor = 'bg-rose-400';
          if (step.sortedIndices?.includes(idx)) bgColor = 'bg-emerald-400';
          if (step.pivotIndex === idx) bgColor = 'bg-purple-500';
          if (step.foundIndex === idx) bgColor = 'bg-emerald-600';

          return (
            <motion.div
              key={idx}
              layout
              initial={{ height: 0 }}
              animate={{ height: `${(val / maxVal) * 100}%` }}
              className={`w-8 rounded-t-lg ${bgColor} relative group flex items-end justify-center`}
            >
              <span className="absolute -top-6 text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                {val}
              </span>
              <span className="mb-2 text-[10px] font-bold text-white drop-shadow-sm">{val}</span>
            </motion.div>
          );
        })}
      </div>
    );
  }

  // DP Table Visualizer
  if (['lcs', 'knapsack-01', 'matrix-chain'].includes(algoId)) {
    const table = step.table as number[][];
    if (!table) return null;
    
    let colHeaders: string[] = [];
    let rowHeaders: string[] = [];
    let cornerLabel = "";

    if (algoId === 'lcs') {
      const { s1, s2 } = step.state;
      colHeaders = ["", ...s2.split('')];
      rowHeaders = ["", ...s1.split('')];
      cornerLabel = "LCS";
    } else if (algoId === 'knapsack-01') {
      const { weights, capacity } = step.state;
      colHeaders = Array.from({ length: capacity + 1 }, (_, i) => i.toString());
      rowHeaders = ["0", ...weights.map((_: any, i: number) => `I${i + 1}`)];
      cornerLabel = "W\\I";
    } else if (algoId === 'matrix-chain') {
      const n = table.length - 1;
      colHeaders = Array.from({ length: n }, (_, i) => (i + 1).toString());
      rowHeaders = Array.from({ length: n }, (_, i) => (i + 1).toString());
      cornerLabel = "i\\j";
    }
    
    return (
      <div className="overflow-auto max-h-[400px] w-full p-4">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="border border-slate-200 w-10 h-10 bg-slate-100 text-[10px] font-bold text-slate-400 uppercase">{cornerLabel}</th>
              {colHeaders.map((h, idx) => (
                <th key={idx} className="border border-slate-200 w-10 h-10 bg-slate-50 text-xs font-bold text-indigo-600">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => {
              // For matrix-chain, the table might be (n+1)x(n+1) but we only care about 1..n
              if (algoId === 'matrix-chain' && i === 0) return null;
              
              return (
                <tr key={i}>
                  <th className="border border-slate-200 w-10 h-10 bg-slate-50 text-xs font-bold text-indigo-600">
                    {rowHeaders[algoId === 'matrix-chain' ? i - 1 : i]}
                  </th>
                  {row.map((cell, j) => {
                    if (algoId === 'matrix-chain' && j === 0) return null;
                    const isHighlighted = step.highlightIndices?.[0] === i && step.highlightIndices?.[1] === j;
                    
                    // Path logic for LCS
                    const isInPath = step.path?.some(([pi, pj]) => pi === i && pj === j);
                    let arrow = null;
                    if (algoId === 'lcs' && isInPath && i > 0 && j > 0) {
                      const { s1, s2 } = step.state;
                      const table = step.table as number[][];
                      if (s1[i - 1] === s2[j - 1]) {
                        arrow = (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute top-0.5 left-0.5 text-indigo-400"
                          >
                            <ArrowUpLeft size={10} />
                          </motion.div>
                        );
                      } else if (table[i - 1][j] > table[i][j - 1]) {
                        arrow = (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute top-0.5 left-1/2 -translate-x-1/2 text-indigo-400"
                          >
                            <ArrowUp size={10} />
                          </motion.div>
                        );
                      } else {
                        arrow = (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute top-1/2 left-0.5 -translate-y-1/2 text-indigo-400"
                          >
                            <ArrowLeft size={10} />
                          </motion.div>
                        );
                      }
                    }

                    return (
                      <td 
                        key={j} 
                        className={`border border-slate-200 w-10 h-10 text-center text-xs font-mono transition-colors duration-300 relative ${
                          isHighlighted ? 'bg-indigo-600 text-white font-bold' : 
                          isInPath ? 'bg-indigo-50 text-indigo-700' :
                          'bg-white text-slate-600'
                        }`}
                      >
                        {arrow}
                        {cell === Infinity ? '∞' : cell}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  // String Matching Visualizer
  if (algoId === 'naive-string' || algoId === 'rabin-karp') {
    const { text, pattern, i } = step.state;
    return (
      <div className="flex flex-col items-center space-y-8 w-full">
        <div className="flex space-x-1">
          {text.split('').map((char: string, idx: number) => {
            const isMatch = step.sortedIndices?.includes(idx);
            const isComparing = step.comparingIndices?.includes(idx);
            const isHighlighted = step.highlightIndices?.includes(idx);
            return (
              <div 
                key={idx}
                className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold border-2 transition-all ${
                  isMatch ? 'bg-emerald-100 border-emerald-500 text-emerald-700' :
                  isComparing ? 'bg-amber-100 border-amber-500 text-amber-700' :
                  isHighlighted ? 'bg-indigo-100 border-indigo-500 text-indigo-700' :
                  'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {char}
              </div>
            );
          })}
        </div>
        <div className="flex space-x-1" style={{ marginLeft: `${i * 44}px` }}>
          {pattern.split('').map((char: string, idx: number) => (
            <div 
              key={idx}
              className="w-10 h-10 rounded-lg flex items-center justify-center font-bold border-2 bg-indigo-50 border-indigo-500 text-indigo-700"
            >
              {char}
            </div>
          ))}
        </div>
        {algoId === 'rabin-karp' && (
          <div className="text-xs font-mono text-slate-500 flex space-x-4">
            <span>Pattern Hash: <span className="text-indigo-600 font-bold">{step.state.p}</span></span>
            <span>Current Hash: <span className="text-amber-600 font-bold">{step.state.t}</span></span>
          </div>
        )}
      </div>
    );
  }

  // N-Queens Visualizer
  if (algoId === 'n-queens') {
    const board = step.state as number[][];
    const n = board.length;
    return (
      <div className="flex flex-col items-center">
        <div className="flex">
          <div className="w-10 h-10 bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400 uppercase">Q\C</div>
          {Array.from({ length: n }).map((_, j) => (
            <div key={j} className="w-10 h-10 bg-slate-50 border border-slate-200 flex items-center justify-center text-xs font-bold text-indigo-600">
              {j}
            </div>
          ))}
        </div>
        {board.map((row, i) => (
          <div key={i} className="flex">
            <div className="w-10 h-10 bg-slate-50 border border-slate-200 flex items-center justify-center text-xs font-bold text-indigo-600">
              {i}
            </div>
            {row.map((cell, j) => {
              const isHighlighted = step.highlightIndices?.[0] === i && step.highlightIndices?.[1] === j;
              const isDark = (i + j) % 2 === 1;
              return (
                <div 
                  key={`${i}-${j}`}
                  className={`w-10 h-10 flex items-center justify-center text-xl transition-all border border-slate-200 ${
                    isHighlighted ? 'ring-4 ring-indigo-400 ring-inset' : ''
                  } ${isDark ? 'bg-slate-300' : 'bg-slate-100'}`}
                >
                  {cell === 1 ? '👑' : ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  // Kruskal's Visualizer
  if (algoId === 'kruskal') {
    const { edges, mst, totalWeight } = step.state;
    return (
      <div className="w-full space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {edges.map((edge: any, idx: number) => {
            const isInMst = mst.some((e: any) => e.u === edge.u && e.v === edge.v && e.w === edge.w);
            const isHighlighted = step.highlightIndices?.includes(idx);
            return (
              <div 
                key={idx}
                className={`p-2 rounded-lg border-2 text-xs font-mono flex flex-col items-center transition-all ${
                  isInMst ? 'bg-emerald-100 border-emerald-500 text-emerald-700' :
                  isHighlighted ? 'bg-indigo-100 border-indigo-500 text-indigo-700' :
                  'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <span className="font-bold">({edge.u}, {edge.v})</span>
                <span>W: {edge.w}</span>
              </div>
            );
          })}
        </div>
        <div className="text-center text-sm font-bold text-indigo-600">
          MST Total Weight: {totalWeight}
        </div>
      </div>
    );
  }

  // Prim's Visualizer
  if (algoId === 'prim') {
    const { key, mstSet, totalWeight, mstEdges } = step.state;
    if (key) {
      return (
        <div className="w-full flex flex-wrap justify-center gap-4">
          {key.map((k: number, idx: number) => (
            <div 
              key={idx}
              className={`w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                mstSet[idx] ? 'bg-emerald-100 border-emerald-500 text-emerald-700' :
                step.highlightIndices?.includes(idx) ? 'bg-indigo-100 border-indigo-500 text-indigo-700' :
                'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <span className="text-[10px] font-bold uppercase opacity-50">V{idx}</span>
              <span className="text-sm font-black">{k === Infinity ? '∞' : k}</span>
            </div>
          ))}
        </div>
      );
    }
    return <div className="text-emerald-600 font-bold">MST Complete! Weight: {totalWeight}</div>;
  }

  // Optimal Merge Pattern Visualizer
  if (algoId === 'optimal-merge') {
    const { heap, totalCost, merged } = step.state;
    const maxVal = Math.max(...heap, merged || 0, 1);
    return (
      <div className="w-full space-y-8">
        <div className="flex items-end justify-center space-x-2 h-48">
          {heap.map((val: number, idx: number) => (
            <motion.div
              key={idx}
              layout
              animate={{ height: `${(val / maxVal) * 100}%` }}
              className="w-10 bg-indigo-200 rounded-t-lg relative flex items-end justify-center"
            >
              <span className="mb-2 text-[10px] font-bold text-indigo-700">{val}</span>
            </motion.div>
          ))}
        </div>
        <div className="text-center">
          <p className="text-sm text-slate-500">Total Merge Cost: <span className="text-indigo-600 font-bold">{totalCost}</span></p>
          {merged && <p className="text-xs text-emerald-600 font-medium mt-1">Recently Merged: {merged}</p>}
        </div>
      </div>
    );
  }

  // Fractional Knapsack Visualizer
  if (algoId === 'fractional-knapsack') {
    const { items, capacity, currentWeight, totalValue, selected } = step.state;
    return (
      <div className="w-full space-y-6">
        <div className="flex flex-col items-center">
          <div className="text-xs font-bold text-slate-400 uppercase mb-2">Knapsack Capacity: {capacity}</div>
          <div className="w-full max-w-md h-8 bg-slate-100 rounded-full overflow-hidden border border-slate-200 relative">
            <motion.div 
              animate={{ width: `${(currentWeight / capacity) * 100}%` }}
              className="h-full bg-indigo-500"
            />
            <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-600">
              {currentWeight.toFixed(1)} / {capacity}
            </div>
          </div>
          <div className="mt-2 text-sm font-bold text-emerald-600">Total Value: {totalValue.toFixed(2)}</div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((item: any, idx: number) => {
            const selection = selected.find((s: any) => s.id === item.id);
            const fraction = selection ? selection.fraction : 0;
            return (
              <div 
                key={idx}
                className={`p-3 rounded-2xl border-2 transition-all ${
                  fraction > 0 ? 'bg-emerald-50 border-emerald-500' : 'bg-slate-50 border-slate-100'
                }`}
              >
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Item {item.id}</div>
                <div className="text-xs font-bold">V: {item.v} | W: {item.w}</div>
                <div className="text-[10px] text-slate-500 mt-1">Ratio: {item.ratio.toFixed(2)}</div>
                {fraction > 0 && (
                  <div className="mt-2 h-1.5 w-full bg-emerald-200 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600" style={{ width: `${fraction * 100}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Power Visualizer
  if (algoId === 'power') {
    const { base, exp, res, finalRes, half } = step.state;
    return (
      <div className="flex flex-col items-center justify-center space-y-6">
        <div className="text-4xl font-black text-slate-800">
          {base}<sup className="text-2xl">{exp}</sup>
        </div>
        
        <div className="flex items-center space-x-4">
          {half !== undefined && (
            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 text-center">
              <div className="text-[10px] font-bold text-indigo-400 uppercase mb-1">Subproblem</div>
              <div className="text-lg font-bold text-indigo-700">{base}<sup>{half}</sup></div>
            </div>
          )}
          {res !== undefined && (
            <>
              <ChevronRight className="text-slate-300" />
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
                <div className="text-[10px] font-bold text-emerald-400 uppercase mb-1">Result</div>
                <div className="text-lg font-bold text-emerald-700">{res}</div>
              </div>
            </>
          )}
        </div>

        {finalRes !== undefined && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-indigo-600 text-white rounded-3xl shadow-xl shadow-indigo-100 text-center"
          >
            <div className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">Final Result</div>
            <div className="text-3xl font-black">{finalRes}</div>
          </motion.div>
        )}
      </div>
    );
  }

  return <div className="text-slate-400 italic">Visualization for this algorithm is coming soon...</div>;
};

// --- Main App Component ---

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('home');
  const [selectedAlgoId, setSelectedAlgoId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showComplexityGuide, setShowComplexityGuide] = useState(false);
  
  const [inputData, setInputData] = useState("");
  const [steps, setSteps] = useState<Algos.Step[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  const selectedAlgo = useMemo(() => 
    ALGORITHMS.find(a => a.id === selectedAlgoId), 
    [selectedAlgoId]
  );

  const studyNotes = useMemo(() => {
    if (!selectedAlgo) return null;

    return [
      selectedAlgo.description,
      `Target complexity: ${selectedAlgo.complexity.theoretical} time and ${selectedAlgo.complexity.space} space.`,
      'Use the step controls to compare each state change in the visualization with the input you provided.'
    ];
  }, [selectedAlgo]);

  const complexityGuide = useMemo(() => {
    switch (selectedAlgoId) {
      case 'merge-sort':
      case 'quick-sort':
      case 'binary-search':
      case 'count-occurrences':
      case 'min-max':
      case 'fractional-knapsack':
      case 'optimal-merge':
        return ['n = number of input elements or files'];
      case 'power':
        return ['n = exponent value', 'x = base value'];
      case 'lcs':
        return ['m = length of the first string', 'n = length of the second string'];
      case 'knapsack-01':
        return ['n = number of items', 'W = knapsack capacity'];
      case 'matrix-chain':
        return ['n = number of matrices', 'p = array of matrix dimensions'];
      case 'naive-string':
      case 'rabin-karp':
        return ['n = length of the text', 'm = length of the pattern'];
      case 'kruskal':
        return ['E = number of edges', 'V = number of vertices'];
      case 'prim':
        return ['V = number of vertices in the graph'];
      case 'n-queens':
        return ['N = board size / number of queens'];
      default:
        return [];
    }
  }, [selectedAlgoId]);

  const filteredAlgos = useMemo(() => 
    ALGORITHMS.filter(a => a.category === activeSection),
    [activeSection]
  );

  const navigateTo = (section: Section) => {
    setActiveSection(section);
    setSelectedAlgoId(null);
    setSteps([]);
    setCurrentStepIndex(-1);
    setInputData("");
    setShowComplexityGuide(false);
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const handleRun = () => {
    if (!selectedAlgoId) return;
    
    let resultSteps: Algos.Step[] = [];
    const data = inputData.split(',').map(s => s.trim()).filter(s => s !== "");

    try {
      switch (selectedAlgoId) {
        case 'merge-sort':
          resultSteps = Algos.mergeSort(data.map(Number));
          break;
        case 'quick-sort':
          resultSteps = Algos.quickSort(data.map(Number));
          break;
        case 'binary-search':
          const target = Number(prompt("Enter target value to search:"));
          resultSteps = Algos.binarySearch(data.map(Number), target);
          break;
        case 'power':
          const [base, exp] = data.map(Number);
          resultSteps = Algos.power(base, exp);
          break;
        case 'min-max':
          resultSteps = Algos.minMax(data.map(Number));
          break;
        case 'count-occurrences':
          const countTarget = Number(prompt("Enter target value to count:"));
          resultSteps = Algos.countOccurrences(data.map(Number), countTarget);
          break;
        case 'fractional-knapsack':
          const fkCapacity = Number(prompt("Enter knapsack capacity:"));
          const fkWeights = data.slice(0, data.length / 2).map(Number);
          const fkValues = data.slice(data.length / 2).map(Number);
          const fkItems = fkWeights.map((w, i) => ({ w, v: fkValues[i] }));
          resultSteps = Algos.fractionalKnapsack(fkItems, fkCapacity);
          break;
        case 'lcs':
          const [s1, s2] = data;
          resultSteps = Algos.lcs(s1, s2);
          break;
        case 'knapsack-01':
          const capacity = Number(prompt("Enter knapsack capacity:"));
          const weights = data.slice(0, data.length / 2).map(Number);
          const values = data.slice(data.length / 2).map(Number);
          resultSteps = Algos.knapsack01(weights, values, capacity);
          break;
        case 'matrix-chain':
          resultSteps = Algos.matrixChainMultiplication(data.map(Number));
          break;
        case 'naive-string':
          const [text, pattern] = data;
          resultSteps = Algos.naiveStringMatch(text, pattern);
          break;
        case 'rabin-karp':
          const [rkText, rkPattern] = data;
          resultSteps = Algos.rabinKarp(rkText, rkPattern);
          break;
        case 'n-queens':
          const n = Number(data[0] || 4);
          resultSteps = Algos.nQueens(n);
          break;
        case 'kruskal':
          // Input format: u v w, u v w, ...
          const kEdges = data.map(s => {
            const [u, v, w] = s.trim().split(/\s+/).map(Number);
            return { u, v, w };
          });
          const kVertices = Math.max(...kEdges.flatMap(e => [e.u, e.v])) + 1;
          resultSteps = Algos.kruskal(kEdges, kVertices);
          break;
        case 'prim':
          // Input format: Adjacency matrix rows separated by semicolon or similar
          // Let's assume comma separated values for a square matrix
          const size = Math.sqrt(data.length);
          const adj: number[][] = [];
          for (let i = 0; i < size; i++) {
            adj.push(data.slice(i * size, (i + 1) * size).map(Number));
          }
          resultSteps = Algos.prim(adj);
          break;
        case 'optimal-merge':
          resultSteps = Algos.optimalMergePattern(data.map(Number));
          break;
      }
      setSteps(resultSteps);
      setCurrentStepIndex(0);
      setIsPlaying(false);
    } catch (e) {
      alert("Invalid input format. Please check the example.");
    }
  };

  const nextStep = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const prevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  React.useEffect(() => {
    let timer: any;
    if (isPlaying && currentStepIndex < steps.length - 1) {
      timer = setTimeout(nextStep, 800);
    } else if (currentStepIndex === steps.length - 1) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStepIndex, steps]);

  const currentStep = steps[currentStepIndex];
  const finalAnswer = steps.length > 0 ? formatFinalAnswer(steps[steps.length - 1]) : '-';
  const complexityEstimates = getComplexityEstimates(selectedAlgoId, inputData, steps);

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-100 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center space-x-3 mb-10 px-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
              <Cpu size={24} />
            </div>
            <h1 className="text-xl font-black tracking-tight text-slate-800">My AlgoVisual</h1>
          </div>

          <nav className="flex-1 space-y-2">
            <SidebarItem 
              icon={Home} 
              label="Overview" 
              active={activeSection === 'home'} 
              onClick={() => navigateTo('home')} 
            />
            <div className="pt-4 pb-2 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Categories</div>
            <SidebarItem 
              icon={Zap} 
              label="Divide & Conquer" 
              active={activeSection === 'divide-and-conquer'} 
              onClick={() => navigateTo('divide-and-conquer')} 
            />
            <SidebarItem 
              icon={BookOpen} 
              label="Greedy Algorithms" 
              active={activeSection === 'greedy'} 
              onClick={() => navigateTo('greedy')} 
            />
            <SidebarItem 
              icon={Layers} 
              label="DP & Others" 
              active={activeSection === 'dp-others'} 
              onClick={() => navigateTo('dp-others')} 
            />
          </nav>

          <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center space-x-3 mb-2">
              <Info size={16} className="text-indigo-600" />
              <span className="text-xs font-bold text-slate-700">Learning Tip</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Try different inputs to see how the number of operations changes with input size.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-bottom border-slate-100 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-40">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-slate-100 rounded-lg lg:hidden"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2 text-sm text-slate-400">
              <span>Algorithms</span>
              <ChevronRight size={14} />
              <span className="text-slate-600 font-medium capitalize">
                {activeSection.replace(/-/g, ' ')}
              </span>
              {selectedAlgo && (
                <>
                  <ChevronRight size={14} />
                  <span className="text-indigo-600 font-bold">{selectedAlgo.name}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button 
              onClick={() => {
                setSteps([]);
                setCurrentStepIndex(-1);
                setInputData("");
              }}
              className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
            >
              <RefreshCw size={20} />
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <AnimatePresence mode="wait">
            {activeSection === 'home' ? (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-5xl mx-auto"
              >
                <div className="mb-12">
                  <h2 className="text-4xl font-black text-slate-800 mb-4 tracking-tight">Master Algorithms Through <span className="text-indigo-600">Visualization</span></h2>
                  <p className="text-sm font-semibold text-indigo-600 mb-3">Created by You</p>
                  <p className="text-lg text-slate-500 max-w-2xl leading-relaxed">
                    A personal interactive learning project designed to help you understand complex algorithms through step-by-step execution and visual feedback.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mb-6">
                      <Zap size={24} />
                    </div>
                    <h3 className="text-xl font-bold mb-3">Divide & Conquer</h3>
                    <p className="text-slate-500 text-sm mb-6 leading-relaxed">Break problems into smaller subproblems, solve them recursively, and combine results.</p>
                    <button 
                      onClick={() => navigateTo('divide-and-conquer')}
                      className="text-indigo-600 font-bold text-sm flex items-center hover:underline"
                    >
                      Explore 6 Algorithms <ChevronRight size={16} className="ml-1" />
                    </button>
                  </div>

                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                      <BookOpen size={24} />
                    </div>
                    <h3 className="text-xl font-bold mb-3">Greedy Strategy</h3>
                    <p className="text-slate-500 text-sm mb-6 leading-relaxed">Make the locally optimal choice at each stage with the hope of finding a global optimum.</p>
                    <button 
                      onClick={() => navigateTo('greedy')}
                      className="text-indigo-600 font-bold text-sm flex items-center hover:underline"
                    >
                      Explore 4 Algorithms <ChevronRight size={16} className="ml-1" />
                    </button>
                  </div>

                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mb-6">
                      <Layers size={24} />
                    </div>
                    <h3 className="text-xl font-bold mb-3">DP & Others</h3>
                    <p className="text-slate-500 text-sm mb-6 leading-relaxed">Solve complex problems by breaking them down into simpler subproblems and storing results.</p>
                    <button 
                      onClick={() => navigateTo('dp-others')}
                      className="text-indigo-600 font-bold text-sm flex items-center hover:underline"
                    >
                      Explore 6 Algorithms <ChevronRight size={16} className="ml-1" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : selectedAlgo ? (
              <motion.div
                key={selectedAlgo.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-6xl mx-auto"
              >
                <div className="flex flex-col lg:flex-row gap-8">
                  {/* Left Column: Controls & Info */}
                  <div className="w-full lg:w-1/3 space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <button 
                        onClick={() => {
                          setSelectedAlgoId(null);
                          setSteps([]);
                          setCurrentStepIndex(-1);
                        }}
                        className="text-slate-400 hover:text-slate-600 text-sm mb-4 flex items-center"
                      >
                        <ChevronLeft size={16} className="mr-1" /> Back to list
                      </button>
                      <h2 className="text-2xl font-black text-slate-800 mb-2">{selectedAlgo.name}</h2>
                      <p className="text-slate-500 text-sm mb-6">{selectedAlgo.description}</p>
                      
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 col-span-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Time Complexity</div>
                          <div className="text-sm font-mono font-bold text-indigo-600">{selectedAlgo.complexity.theoretical}</div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="text-[10px] font-mono text-slate-500">{complexityEstimates.time}</div>
                            <button
                              type="button"
                              onClick={() => setShowComplexityGuide(prev => !prev)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 hover:text-indigo-700"
                            >
                              <Info size={12} />
                              What do these letters mean?
                            </button>
                          </div>
                          {showComplexityGuide && complexityGuide.length > 0 ? (
                            <div className="mt-3 rounded-xl bg-white border border-slate-200 p-3">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Variable Guide</div>
                              <ul className="space-y-1 text-[11px] text-slate-600 leading-relaxed">
                                {complexityGuide.map((item) => (
                                  <li key={item}>• {item}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 col-span-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Final Answer</div>
                          <div className="text-sm font-mono font-bold text-emerald-600 break-words">{finalAnswer}</div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 mb-1">Input Format</div>
                          <div className="text-xs text-indigo-700 leading-relaxed">{selectedAlgo.inputFormat}</div>
                        </div>
                        <label className="block">
                          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Input Data</span>
                          <input 
                            type="text" 
                            value={inputData}
                            onChange={(e) => setInputData(e.target.value)}
                            placeholder={
                              selectedAlgoId === 'lcs' ? "string1, string2" :
                              selectedAlgoId === 'knapsack-01' ? "weights, values" :
                              selectedAlgoId === 'kruskal' ? "u v w, u v w, ..." :
                              selectedAlgoId === 'prim' ? "matrix values (row by row)" :
                              "e.g. 5, 2, 9, 1, 5, 6"
                            }
                            className="mt-1 block w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                          />
                        </label>
                        <div className="flex gap-2">
                          <button 
                            onClick={handleRun}
                            className="flex-1 bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center"
                          >
                            <Play size={18} className="mr-2" /> Run
                          </button>
                          <button 
                            onClick={() => {
                              const randomData = Array.from({ length: 8 }, () => Math.floor(Math.random() * 50)).join(', ');
                              setInputData(randomData);
                            }}
                            className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all"
                            title="Generate Random Input"
                          >
                            <RefreshCw size={18} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-indigo-900 text-white p-6 rounded-3xl shadow-xl shadow-indigo-100">
                      <div className="flex items-center space-x-2 mb-4">
                        <Info size={20} className="text-indigo-300" />
                        <h3 className="font-bold">Study Notes</h3>
                      </div>
                      <div className="space-y-3 text-indigo-100 text-sm leading-relaxed">
                        {studyNotes?.map((note) => (
                          <p key={note}>{note}</p>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <div className="flex items-center space-x-2 mb-4">
                        <Cpu size={20} className="text-indigo-600" />
                        <h3 className="font-bold text-slate-800">Quick Tips</h3>
                      </div>
                      <ul className="space-y-3 text-sm text-slate-600 leading-relaxed">
                        <li>Double-check the input format before running an algorithm.</li>
                        <li>Use the step controls to compare each state change.</li>
                        <li>Try a second input to see how the visualization changes.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Right Column: Visualization */}
                  <div className="flex-1 space-y-6">
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm min-h-[400px] flex flex-col">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="font-bold text-slate-800">Visualization</h3>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <button 
                              onClick={prevStep}
                              disabled={currentStepIndex <= 0}
                              className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
                            >
                              <SkipBack size={18} />
                            </button>
                            <button 
                              onClick={() => setIsPlaying(!isPlaying)}
                              disabled={steps.length === 0}
                              className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50"
                            >
                              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                            </button>
                            <button 
                              onClick={nextStep}
                              disabled={currentStepIndex >= steps.length - 1}
                              className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
                            >
                              <SkipForward size={18} />
                            </button>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`w-3 h-3 rounded-full ${steps.length > 0 ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                              {steps.length > 0 ? `Step ${currentStepIndex + 1} / ${steps.length}` : 'Idle'}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-2xl p-4 overflow-hidden">
                        {steps.length > 0 ? (
                          <Visualizer algoId={selectedAlgoId} step={currentStep} />
                        ) : (
                          <div className="text-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Play size={24} className="text-slate-300" />
                            </div>
                            <p className="text-slate-400 text-sm font-medium">Enter input and click Run to visualize</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <h3 className="font-bold text-slate-800 mb-4">Step-by-Step Analysis</h3>
                      <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                        {steps.length > 0 ? (
                          steps.slice(0, currentStepIndex + 1).map((step, i) => (
                            <motion.div 
                              key={i} 
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className={`flex items-start space-x-4 p-3 rounded-2xl transition-colors ${i === currentStepIndex ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-slate-50'}`}
                            >
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${i === currentStepIndex ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-600'}`}>
                                {i + 1}
                              </div>
                              <p className={`text-sm leading-relaxed ${i === currentStepIndex ? 'text-indigo-900 font-medium' : 'text-slate-500'}`}>
                                {step.description}
                              </p>
                            </motion.div>
                          ))
                        ) : (
                          [1, 2, 3].map(i => (
                            <div key={i} className="flex items-start space-x-4 p-3 rounded-2xl opacity-30">
                              <div className="w-6 h-6 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                {i}
                              </div>
                              <p className="text-sm text-slate-400 leading-relaxed">
                                Wait for execution to see the detailed step-by-step breakdown.
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeSection}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="mb-10">
                  <h2 className="text-3xl font-black text-slate-800 mb-2 capitalize">{activeSection.replace(/-/g, ' ')}</h2>
                  <p className="text-slate-500">Select an algorithm to start visualizing its execution.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredAlgos.map(algo => (
                    <div key={algo.id}>
                      <AlgorithmCard 
                        algo={algo} 
                        onClick={() => setSelectedAlgoId(algo.id)} 
                      />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

    </div>
  );
}