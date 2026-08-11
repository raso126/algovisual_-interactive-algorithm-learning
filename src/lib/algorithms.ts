/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// --- Types for Visualization ---
export interface Step {
  description: string;
  state: any;
  finalAnswer?: string;
  highlightIndices?: number[];
  comparingIndices?: number[];
  swappingIndices?: number[];
  sortedIndices?: number[];
  pivotIndex?: number;
  foundIndex?: number;
  table?: any[][];
  graph?: any;
  path?: [number, number][];
}

// --- Divide and Conquer ---

export const mergeSort = (arr: number[]): Step[] => {
  const steps: Step[] = [];
  const array = [...arr];

  const merge = (left: number, mid: number, right: number) => {
    const leftArr = array.slice(left, mid + 1);
    const rightArr = array.slice(mid + 1, right + 1);
    let i = 0, j = 0, k = left;

    steps.push({
      description: `Merging subarrays [${leftArr}] and [${rightArr}]`,
      state: [...array],
      highlightIndices: Array.from({ length: right - left + 1 }, (_, idx) => left + idx)
    });

    while (i < leftArr.length && j < rightArr.length) {
      steps.push({
        description: `Comparing ${leftArr[i]} and ${rightArr[j]}`,
        state: [...array],
        comparingIndices: [left + i, mid + 1 + j]
      });
      if (leftArr[i] <= rightArr[j]) {
        array[k] = leftArr[i];
        i++;
      } else {
        array[k] = rightArr[j];
        j++;
      }
      k++;
    }

    while (i < leftArr.length) {
      array[k] = leftArr[i];
      i++;
      k++;
    }
    while (j < rightArr.length) {
      array[k] = rightArr[j];
      j++;
      k++;
    }

    steps.push({
      description: `Merged result: [${array.slice(left, right + 1)}]`,
      state: [...array],
      sortedIndices: Array.from({ length: right - left + 1 }, (_, idx) => left + idx)
    });
  };

  const sort = (left: number, right: number) => {
    if (left >= right) return;
    const mid = Math.floor((left + right) / 2);
    
    steps.push({
      description: `Dividing array at index ${mid}`,
      state: [...array],
      highlightIndices: [mid]
    });

    sort(left, mid);
    sort(mid + 1, right);
    merge(left, mid, right);
  };

  sort(0, array.length - 1);
  steps.push({
    description: "Sorting complete!",
    state: [...array],
    sortedIndices: Array.from({ length: array.length }, (_, i) => i),
    finalAnswer: `[${array.join(', ')}]`
  });
  return steps;
};

export const quickSort = (arr: number[]): Step[] => {
  const steps: Step[] = [];
  const array = [...arr];

  const partition = (low: number, high: number) => {
    const pivot = array[high];
    let i = low - 1;

    steps.push({
      description: `Choosing pivot: ${pivot} at index ${high}`,
      state: [...array],
      pivotIndex: high
    });

    for (let j = low; j < high; j++) {
      steps.push({
        description: `Comparing ${array[j]} with pivot ${pivot}`,
        state: [...array],
        comparingIndices: [j, high],
        pivotIndex: high
      });
      if (array[j] < pivot) {
        i++;
        [array[i], array[j]] = [array[j], array[i]];
        steps.push({
          description: `Swapping ${array[i]} and ${array[j]}`,
          state: [...array],
          swappingIndices: [i, j],
          pivotIndex: high
        });
      }
    }
    [array[i + 1], array[high]] = [array[high], array[i + 1]];
    steps.push({
      description: `Placing pivot at index ${i + 1}`,
      state: [...array],
      swappingIndices: [i + 1, high],
      pivotIndex: i + 1
    });
    return i + 1;
  };

  const sort = (low: number, high: number) => {
    if (low < high) {
      const pi = partition(low, high);
      sort(low, pi - 1);
      sort(pi + 1, high);
    }
  };

  sort(0, array.length - 1);
  steps.push({
    description: "Sorting complete!",
    state: [...array],
    sortedIndices: Array.from({ length: array.length }, (_, i) => i),
    finalAnswer: `[${array.join(', ')}]`
  });
  return steps;
};

export const binarySearch = (arr: number[], target: number): Step[] => {
  const steps: Step[] = [];
  const array = [...arr].sort((a, b) => a - b); // Ensure sorted
  let low = 0;
  let high = array.length - 1;

  steps.push({
    description: `Starting binary search for ${target} in sorted array`,
    state: [...array]
  });

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    steps.push({
      description: `Checking middle element at index ${mid} (value: ${array[mid]})`,
      state: [...array],
      highlightIndices: [mid],
      comparingIndices: Array.from({ length: high - low + 1 }, (_, i) => low + i)
    });

    if (array[mid] === target) {
      steps.push({
        description: `Found ${target} at index ${mid}!`,
        state: [...array],
        foundIndex: mid,
        finalAnswer: `${target} found at index ${mid}`
      });
      return steps;
    }

    if (array[mid] < target) {
      steps.push({
        description: `${array[mid]} < ${target}, searching right half`,
        state: [...array]
      });
      low = mid + 1;
    } else {
      steps.push({
        description: `${array[mid]} > ${target}, searching left half`,
        state: [...array]
      });
      high = mid - 1;
    }
  }

  steps.push({
    description: `${target} not found in the array.`,
    state: [...array],
    foundIndex: -1,
    finalAnswer: `${target} not found`
  });
  return steps;
};

// --- Greedy Algorithms ---

export const fractionalKnapsack = (items: { w: number, v: number }[], capacity: number): Step[] => {
  const steps: Step[] = [];
  const sortedItems = items.map((item, i) => ({ ...item, id: i, ratio: item.v / item.w }))
    .sort((a, b) => b.ratio - a.ratio);

  let currentWeight = 0;
  let totalValue = 0;
  const selected: any[] = [];

  steps.push({
    description: `Sorting items by value/weight ratio: ${sortedItems.map(it => it.ratio.toFixed(2)).join(', ')}`,
    state: { items: sortedItems, capacity, currentWeight, totalValue, selected: [] }
  });

  for (const item of sortedItems) {
    if (currentWeight + item.w <= capacity) {
      currentWeight += item.w;
      totalValue += item.v;
      selected.push({ ...item, fraction: 1 });
      steps.push({
        description: `Adding full item ${item.id} (Value: ${item.v}, Weight: ${item.w})`,
        state: { items: sortedItems, capacity, currentWeight, totalValue, selected: [...selected] }
      });
    } else {
      const remain = capacity - currentWeight;
      const fraction = remain / item.w;
      totalValue += item.v * fraction;
      currentWeight += remain;
      selected.push({ ...item, fraction });
      steps.push({
        description: `Adding ${ (fraction * 100).toFixed(0) }% of item ${item.id} to fill capacity`,
        state: { items: sortedItems, capacity, currentWeight, totalValue, selected: [...selected] }
      });
      break;
    }
  }

  steps.push({
    description: `Knapsack filled! Total Value: ${totalValue.toFixed(2)}`,
    state: { items: sortedItems, capacity, currentWeight, totalValue, selected: [...selected] },
    finalAnswer: `Maximum value: ${totalValue.toFixed(2)} (weight used: ${currentWeight}/${capacity})`
  });

  return steps;
};

// --- Dynamic Programming ---

export const lcs = (s1: string, s2: string): Step[] => {
  const steps: Step[] = [];
  const m = s1.length;
  const n = s2.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  steps.push({
    description: "Initializing DP table with zeros",
    state: { s1, s2 },
    table: dp.map(row => [...row])
  });

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        steps.push({
          description: `Characters match: '${s1[i - 1]}'. Incrementing diagonal value.`,
          state: { s1, s2, i, j },
          table: dp.map(row => [...row]),
          highlightIndices: [i, j]
        });
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        steps.push({
          description: `Characters differ: '${s1[i - 1]}' vs '${s2[j - 1]}'. Taking max of top and left.`,
          state: { s1, s2, i, j },
          table: dp.map(row => [...row]),
          highlightIndices: [i, j]
        });
      }
    }
  }

  // Backtrack to find the string
  let res = "";
  let i = m, j = n;
  const path: [number, number][] = [[i, j]];

  while (i > 0 && j > 0) {
    if (s1[i - 1] === s2[j - 1]) {
      res = s1[i - 1] + res;
      i--;
      j--;
      steps.push({
        description: `Characters match: '${s1[i]}'. Backtracking diagonally.`,
        state: { s1, s2, i, j, result: res },
        table: dp.map(row => [...row]),
        path: [...path],
        highlightIndices: [i, j]
      });
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
      steps.push({
        description: `Top value is greater. Backtracking up.`,
        state: { s1, s2, i, j, result: res },
        table: dp.map(row => [...row]),
        path: [...path],
        highlightIndices: [i, j]
      });
    } else {
      j--;
      steps.push({
        description: `Left value is greater or equal. Backtracking left.`,
        state: { s1, s2, i, j, result: res },
        table: dp.map(row => [...row]),
        path: [...path],
        highlightIndices: [i, j]
      });
    }
    path.push([i, j]);
  }

  steps.push({
    description: `LCS found: "${res}" with length ${dp[m][n]}`,
    state: { s1, s2, result: res },
    table: dp.map(row => [...row]),
    path: [...path],
    finalAnswer: `LCS: "${res}" (length ${dp[m][n]})`
  });

  return steps;
};

export const power = (x: number, n: number): Step[] => {
  const steps: Step[] = [];
  
  const calculate = (base: number, exp: number): number => {
    if (exp === 0) {
      steps.push({ description: `Base case: ${base}^0 = 1`, state: { base, exp, result: 1 } });
      return 1;
    }
    if (exp === 1) {
      steps.push({ description: `Base case: ${base}^1 = ${base}`, state: { base, exp, result: base } });
      return base;
    }
    
    const half = Math.floor(exp / 2);
    steps.push({ description: `Dividing: calculating ${base}^${half}`, state: { base, exp, half } });
    const res = calculate(base, half);
    
    let finalRes;
    if (exp % 2 === 0) {
      finalRes = res * res;
      steps.push({ description: `Even exponent: (${base}^${half})^2 = ${res} * ${res} = ${finalRes}`, state: { base, exp, res, finalRes } });
    } else {
      finalRes = base * res * res;
      steps.push({ description: `Odd exponent: ${base} * (${base}^${half})^2 = ${base} * ${res} * ${res} = ${finalRes}`, state: { base, exp, res, finalRes } });
    }
    return finalRes;
  };

  const result = calculate(x, n);
  steps.push({
    description: `Final result: ${x}^${n} = ${result}`,
    state: { base: x, exp: n, result },
    finalAnswer: `${x}^${n} = ${result}`
  });
  return steps;
};

export const minMax = (arr: number[]): Step[] => {
  const steps: Step[] = [];
  const array = [...arr];
  
  const findMinMax = (low: number, high: number): { min: number, max: number } => {
    if (low === high) {
      steps.push({ 
        description: `Base case: single element ${array[low]}`, 
        state: [...array], 
        highlightIndices: [low] 
      });
      return { min: array[low], max: array[low] };
    }
    
    if (high === low + 1) {
      const min = Math.min(array[low], array[high]);
      const max = Math.max(array[low], array[high]);
      steps.push({ 
        description: `Base case: two elements ${array[low]}, ${array[high]}. Min: ${min}, Max: ${max}`, 
        state: [...array], 
        highlightIndices: [low, high] 
      });
      return { min, max };
    }
    
    const mid = Math.floor((low + high) / 2);
    steps.push({ 
      description: `Dividing range [${low}, ${high}] at ${mid}`, 
      state: [...array],
      highlightIndices: [mid]
    });
    
    const left = findMinMax(low, mid);
    const right = findMinMax(mid + 1, high);
    
    const finalMin = Math.min(left.min, right.min);
    const finalMax = Math.max(left.max, right.max);
    
    steps.push({ 
      description: `Merging results for [${low}, ${high}]. Left min/max: ${left.min}/${left.max}, Right min/max: ${right.min}/${right.max}. Final min/max: ${finalMin}/${finalMax}`, 
      state: [...array],
      highlightIndices: Array.from({ length: high - low + 1 }, (_, i) => low + i)
    });
    
    return { min: finalMin, max: finalMax };
  };

  if (array.length > 0) {
    const result = findMinMax(0, array.length - 1);
    steps.push({
      description: `Final result: min = ${result.min}, max = ${result.max}`,
      state: [...array],
      highlightIndices: Array.from({ length: array.length }, (_, i) => i),
      finalAnswer: `Min: ${result.min}, Max: ${result.max}`
    });
  } else {
    steps.push({
      description: 'Array is empty, no min/max values available.',
      state: [],
      finalAnswer: 'No min/max (empty input)'
    });
  }
  return steps;
};

export const knapsack01 = (weights: number[], values: number[], capacity: number): Step[] => {
  const steps: Step[] = [];
  const n = weights.length;
  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));

  const baseState = { weights, values, capacity };

  steps.push({
    description: "Initializing DP table for 0/1 Knapsack",
    state: baseState,
    table: dp.map(row => [...row])
  });

  for (let i = 1; i <= n; i++) {
    for (let w = 1; w <= capacity; w++) {
      if (weights[i - 1] <= w) {
        const take = values[i - 1] + dp[i - 1][w - weights[i - 1]];
        const skip = dp[i - 1][w];
        dp[i][w] = Math.max(take, skip);
        steps.push({ 
          description: `Item ${i} (W:${weights[i-1]}, V:${values[i-1]}) fits in capacity ${w}. Max of taking it (${take}) or skipping it (${skip}) is ${dp[i][w]}`, 
          state: { ...baseState, i, w, take, skip }, 
          table: dp.map(row => [...row]),
          highlightIndices: [i, w]
        });
      } else {
        dp[i][w] = dp[i - 1][w];
        steps.push({ 
          description: `Item ${i} (W:${weights[i-1]}) too heavy for capacity ${w}. Carrying over value ${dp[i][w]}`, 
          state: { ...baseState, i, w }, 
          table: dp.map(row => [...row]),
          highlightIndices: [i, w]
        });
      }
    }
  }

  steps.push({
    description: `0/1 Knapsack complete! Maximum value: ${dp[n][capacity]}`,
    state: { ...baseState, result: dp[n][capacity] },
    table: dp.map(row => [...row]),
    finalAnswer: `Maximum value: ${dp[n][capacity]}`
  });

  return steps;
};

export const naiveStringMatch = (text: string, pattern: string): Step[] => {
  const steps: Step[] = [];
  const n = text.length;
  const m = pattern.length;
  const matchIndices: number[] = [];

  for (let i = 0; i <= n - m; i++) {
    steps.push({ 
      description: `Checking pattern at shift ${i}`, 
      state: { text, pattern, i },
      highlightIndices: Array.from({ length: m }, (_, k) => i + k)
    });
    
    let j;
    for (j = 0; j < m; j++) {
      steps.push({
        description: `Comparing text[${i+j}]='${text[i+j]}' and pattern[${j}]='${pattern[j]}'`,
        state: { text, pattern, i, j },
        comparingIndices: [i + j]
      });
      if (text[i + j] !== pattern[j]) break;
    }
    
    if (j === m) {
      matchIndices.push(i);
      steps.push({ 
        description: `Pattern found at index ${i}!`, 
        state: { text, pattern, i },
        foundIndex: i,
        sortedIndices: Array.from({ length: m }, (_, k) => i + k)
      });
    }
  }

  const summary = matchIndices.length > 0
    ? `Matches at indices: [${matchIndices.join(', ')}]`
    : 'No match found';

  steps.push({
    description: summary,
    state: { text, pattern, i: matchIndices.length > 0 ? matchIndices[matchIndices.length - 1] : 0, matchIndices },
    finalAnswer: summary
  });
  
  return steps;
};

export const countOccurrences = (arr: number[], target: number): Step[] => {
  const steps: Step[] = [];
  const array = [...arr].sort((a, b) => a - b);
  
  const findFirst = () => {
    let low = 0, high = array.length - 1, res = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      steps.push({ description: `Finding first occurrence: checking index ${mid}`, state: [...array], highlightIndices: [mid] });
      if (array[mid] === target) {
        res = mid;
        high = mid - 1;
      } else if (array[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    return res;
  };

  const findLast = () => {
    let low = 0, high = array.length - 1, res = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      steps.push({ description: `Finding last occurrence: checking index ${mid}`, state: [...array], highlightIndices: [mid] });
      if (array[mid] === target) {
        res = mid;
        low = mid + 1;
      } else if (array[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    return res;
  };

  const first = findFirst();
  const last = findLast();
  const count = first === -1 ? 0 : last - first + 1;
  
  steps.push({ 
    description: `Found ${count} occurrences of ${target} (from index ${first} to ${last})`, 
    state: [...array],
    sortedIndices: first === -1 ? [] : Array.from({ length: count }, (_, i) => first + i),
    finalAnswer: `Count of ${target}: ${count}`
  });
  
  return steps;
};

export const rabinKarp = (text: string, pattern: string): Step[] => {
  const steps: Step[] = [];
  const n = text.length;
  const m = pattern.length;
  const matchIndices: number[] = [];
  const d = 256; // number of characters in the input alphabet
  const q = 101; // a prime number
  
  let h = 1;
  for (let i = 0; i < m - 1; i++) h = (h * d) % q;
  
  let p = 0; // hash value for pattern
  let t = 0; // hash value for text
  
  for (let i = 0; i < m; i++) {
    p = (d * p + pattern.charCodeAt(i)) % q;
    t = (d * t + text.charCodeAt(i)) % q;
  }
  
  steps.push({ description: `Initial hashes: Pattern=${p}, Text Window=${t}`, state: { text, pattern, i: 0, p, t } });

  for (let i = 0; i <= n - m; i++) {
    steps.push({ 
      description: `Comparing hashes at shift ${i}: Pattern=${p}, Text Window=${t}`, 
      state: { text, pattern, i, p, t },
      highlightIndices: Array.from({ length: m }, (_, k) => i + k)
    });
    
    if (p === t) {
      steps.push({ description: `Hashes match! Checking characters...`, state: { text, pattern, i, p, t } });
      let j;
      for (j = 0; j < m; j++) {
        if (text[i + j] !== pattern[j]) break;
      }
      if (j === m) {
        matchIndices.push(i);
        steps.push({ description: `Pattern found at index ${i}!`, state: { text, pattern, i, p, t }, foundIndex: i });
      }
    }
    
    if (i < n - m) {
      t = (d * (t - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % q;
      if (t < 0) t = (t + q);
      steps.push({ description: `Rolling hash: new text window hash is ${t}`, state: { text, pattern, i: i + 1, p, t } });
    }
  }

  const summary = matchIndices.length > 0
    ? `Matches at indices: [${matchIndices.join(', ')}]`
    : 'No match found';

  steps.push({
    description: summary,
    state: { text, pattern, i: matchIndices.length > 0 ? matchIndices[matchIndices.length - 1] : 0, p, t, matchIndices },
    finalAnswer: summary
  });
  
  return steps;
};

export const matrixChainMultiplication = (p: number[]): Step[] => {
  const steps: Step[] = [];
  const n = p.length - 1;
  const m = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  
  steps.push({ description: "Initializing DP table for Matrix Chain Multiplication", state: { p }, table: m.map(row => [...row]) });

  for (let L = 2; L <= n; L++) {
    for (let i = 1; i <= n - L + 1; i++) {
      const j = i + L - 1;
      m[i][j] = Infinity;
      for (let k = i; k <= j - 1; k++) {
        const q = m[i][k] + m[k + 1][j] + p[i - 1] * p[k] * p[j];
        if (q < m[i][j]) {
          m[i][j] = q;
        }
        steps.push({ 
          description: `Calculating m[${i}][${j}] using split at k=${k}: cost is ${q}`, 
          state: { i, j, k, q }, 
          table: m.map(row => [...row]),
          highlightIndices: [i, j]
        });
      }
    }
  }

  const result = n > 0 ? m[1][n] : 0;
  steps.push({
    description: `Matrix chain complete! Minimum scalar multiplications: ${result}`,
    state: { p, result },
    table: m.map(row => [...row]),
    finalAnswer: `Minimum scalar multiplications: ${result}`
  });
  
  return steps;
};

export const nQueens = (n: number): Step[] => {
  const steps: Step[] = [];
  const board = Array.from({ length: n }, () => Array(n).fill(0));
  
  const isSafe = (row: number, col: number) => {
    for (let i = 0; i < col; i++) if (board[row][i]) return false;
    for (let i = row, j = col; i >= 0 && j >= 0; i--, j--) if (board[i][j]) return false;
    for (let i = row, j = col; j >= 0 && i < n; i++, j--) if (board[i][j]) return false;
    return true;
  };

  const solve = (col: number) => {
    if (col >= n) {
      steps.push({ description: "Found a solution!", state: board.map(row => [...row]) });
      return true;
    }

    for (let i = 0; i < n; i++) {
      steps.push({ description: `Trying to place queen at (${i}, ${col})`, state: board.map(row => [...row]), highlightIndices: [i, col] });
      if (isSafe(i, col)) {
        board[i][col] = 1;
        steps.push({ description: `Placed queen at (${i}, ${col})`, state: board.map(row => [...row]) });
        if (solve(col + 1)) return true;
        board[i][col] = 0;
        steps.push({ description: `Backtracking from (${i}, ${col})`, state: board.map(row => [...row]) });
      }
    }
    return false;
  };

  const solved = solve(0);
  if (solved) {
    steps.push({
      description: `N-Queens solved for N=${n}.`,
      state: board.map(row => [...row]),
      finalAnswer: `A valid board arrangement was found for N=${n}`
    });
  } else {
    steps.push({
      description: `No solution exists for N=${n}.`,
      state: board.map(row => [...row]),
      finalAnswer: `No valid arrangement exists for N=${n}`
    });
  }
  return steps;
};

export const kruskal = (edges: { u: number, v: number, w: number }[], numVertices: number): Step[] => {
  const steps: Step[] = [];
  const sortedEdges = [...edges].sort((a, b) => a.w - b.w);
  const parent = Array.from({ length: numVertices }, (_, i) => i);
  
  const find = (i: number): number => {
    if (parent[i] === i) return i;
    return find(parent[i]);
  };

  const union = (i: number, j: number) => {
    const rootI = find(i);
    const rootJ = find(j);
    if (rootI !== rootJ) {
      parent[rootI] = rootJ;
      return true;
    }
    return false;
  };

  steps.push({ 
    description: "Sorted edges by weight", 
    state: { edges: sortedEdges, mst: [], totalWeight: 0 },
    graph: { edges: sortedEdges, nodes: numVertices }
  });

  const mst: any[] = [];
  let totalWeight = 0;

  for (const edge of sortedEdges) {
    steps.push({ 
      description: `Checking edge (${edge.u}, ${edge.v}) with weight ${edge.w}`, 
      state: { edges: sortedEdges, mst: [...mst], totalWeight },
      highlightIndices: [edges.indexOf(edge)] // This might be tricky if indices change
    });

    const rootU = find(edge.u);
    const rootV = find(edge.v);

    if (rootU !== rootV) {
      union(rootU, rootV);
      mst.push(edge);
      totalWeight += edge.w;
      steps.push({ 
        description: `Edge (${edge.u}, ${edge.v}) doesn't form a cycle. Added to MST.`, 
        state: { edges: sortedEdges, mst: [...mst], totalWeight },
        sortedIndices: [edges.indexOf(edge)]
      });
    } else {
      steps.push({ 
        description: `Edge (${edge.u}, ${edge.v}) forms a cycle. Skipped.`, 
        state: { edges: sortedEdges, mst: [...mst], totalWeight }
      });
    }
  }

  steps.push({ 
    description: `MST complete! Total weight: ${totalWeight}`, 
    state: { edges: sortedEdges, mst: [...mst], totalWeight },
    finalAnswer: `MST total weight: ${totalWeight}`
  });

  return steps;
};

export const prim = (adj: number[][]): Step[] => {
  const steps: Step[] = [];
  const n = adj.length;
  const parent = Array(n).fill(-1);
  const key = Array(n).fill(Infinity);
  const mstSet = Array(n).fill(false);

  key[0] = 0;
  
  steps.push({ description: "Starting Prim's from vertex 0", state: { key: [...key], mstSet: [...mstSet] } });

  for (let count = 0; count < n; count++) {
    let u = -1;
    let min = Infinity;
    for (let v = 0; v < n; v++) {
      if (!mstSet[v] && key[v] < min) {
        min = key[v];
        u = v;
      }
    }

    if (u === -1) break;

    mstSet[u] = true;
    steps.push({ 
      description: `Picked vertex ${u} with minimum key ${min}`, 
      state: { key: [...key], mstSet: [...mstSet] },
      highlightIndices: [u]
    });

    for (let v = 0; v < n; v++) {
      if (adj[u][v] && !mstSet[v] && adj[u][v] < key[v]) {
        parent[v] = u;
        key[v] = adj[u][v];
        steps.push({ 
          description: `Updated key of vertex ${v} to ${adj[u][v]} via ${u}`, 
          state: { key: [...key], mstSet: [...mstSet] },
          comparingIndices: [v]
        });
      }
    }
  }

  const mstEdges = [];
  let totalWeight = 0;
  for (let i = 1; i < n; i++) {
    if (parent[i] !== -1) {
      mstEdges.push({ u: parent[i], v: i, w: adj[i][parent[i]] });
      totalWeight += adj[i][parent[i]];
    }
  }

  steps.push({
    description: `Prim's complete! Total weight: ${totalWeight}`,
    state: { mstEdges, totalWeight },
    finalAnswer: `MST total weight: ${totalWeight}`
  });
  return steps;
};

export const optimalMergePattern = (files: number[]): Step[] => {
  const steps: Step[] = [];
  let heap = [...files].sort((a, b) => a - b);
  let totalCost = 0;

  steps.push({ description: `Initial files: [${heap.join(', ')}]`, state: { heap: [...heap], totalCost } });

  while (heap.length > 1) {
    const first = heap.shift()!;
    const second = heap.shift()!;
    const merged = first + second;
    totalCost += merged;
    
    steps.push({ 
      description: `Merging smallest files ${first} and ${second}. Merged size: ${merged}. Current total cost: ${totalCost}`, 
      state: { heap: [...heap], first, second, merged, totalCost },
      highlightIndices: [0, 1] // Indices in the original heap before shift
    });

    heap.push(merged);
    heap.sort((a, b) => a - b);
    
    steps.push({ description: `Added merged file ${merged} back and re-sorted: [${heap.join(', ')}]`, state: { heap: [...heap], totalCost } });
  }

  steps.push({
    description: `All files merged! Optimal merge cost: ${totalCost}`,
    state: { heap: [...heap], totalCost },
    finalAnswer: `Optimal merge cost: ${totalCost}`
  });
  return steps;
};
