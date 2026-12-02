/**
 * Curated pool of classic LeetCode problems (tag names match LeetCode's own tags).
 * LeetCode's full problem list needs auth for some fields, so we keep a
 * hand-picked, interview-focused pool here. Extend freely.
 */
const P = (slug, title, difficulty, tags) => ({
  key: slug,
  title,
  difficulty,
  tags,
  url: `https://leetcode.com/problems/${slug}/`,
});

export const LEETCODE_PROBLEMS = [
  // Array / Hash Table
  P('two-sum', 'Two Sum', 'Easy', ['Array', 'Hash Table']),
  P('contains-duplicate', 'Contains Duplicate', 'Easy', ['Array', 'Hash Table']),
  P('group-anagrams', 'Group Anagrams', 'Medium', ['Hash Table', 'String']),
  P('top-k-frequent-elements', 'Top K Frequent Elements', 'Medium', ['Hash Table', 'Heap (Priority Queue)']),
  P('product-of-array-except-self', 'Product of Array Except Self', 'Medium', ['Array', 'Prefix Sum']),
  P('longest-consecutive-sequence', 'Longest Consecutive Sequence', 'Medium', ['Hash Table', 'Union Find']),
  P('subarray-sum-equals-k', 'Subarray Sum Equals K', 'Medium', ['Hash Table', 'Prefix Sum']),
  // Two pointers / sliding window
  P('valid-palindrome', 'Valid Palindrome', 'Easy', ['Two Pointers', 'String']),
  P('3sum', '3Sum', 'Medium', ['Two Pointers', 'Sorting']),
  P('container-with-most-water', 'Container With Most Water', 'Medium', ['Two Pointers', 'Greedy']),
  P('trapping-rain-water', 'Trapping Rain Water', 'Hard', ['Two Pointers', 'Stack', 'Dynamic Programming']),
  P('longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'Medium', ['Sliding Window', 'Hash Table']),
  P('minimum-window-substring', 'Minimum Window Substring', 'Hard', ['Sliding Window', 'Hash Table']),
  P('sliding-window-maximum', 'Sliding Window Maximum', 'Hard', ['Sliding Window', 'Monotonic Queue']),
  // Stack
  P('valid-parentheses', 'Valid Parentheses', 'Easy', ['Stack', 'String']),
  P('daily-temperatures', 'Daily Temperatures', 'Medium', ['Stack', 'Monotonic Stack']),
  P('largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'Hard', ['Stack', 'Monotonic Stack']),
  // Binary search
  P('binary-search', 'Binary Search', 'Easy', ['Binary Search']),
  P('search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'Medium', ['Binary Search']),
  P('koko-eating-bananas', 'Koko Eating Bananas', 'Medium', ['Binary Search']),
  P('median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'Hard', ['Binary Search', 'Divide and Conquer']),
  // Linked list
  P('reverse-linked-list', 'Reverse Linked List', 'Easy', ['Linked List']),
  P('linked-list-cycle', 'Linked List Cycle', 'Easy', ['Linked List', 'Two Pointers']),
  P('lru-cache', 'LRU Cache', 'Medium', ['Linked List', 'Hash Table', 'Design']),
  P('merge-k-sorted-lists', 'Merge k Sorted Lists', 'Hard', ['Linked List', 'Heap (Priority Queue)']),
  // Trees
  P('maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', 'Easy', ['Tree', 'Depth-First Search']),
  P('binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'Medium', ['Tree', 'Breadth-First Search']),
  P('validate-binary-search-tree', 'Validate Binary Search Tree', 'Medium', ['Tree', 'Binary Search Tree']),
  P('lowest-common-ancestor-of-a-binary-tree', 'Lowest Common Ancestor of a Binary Tree', 'Medium', ['Tree', 'Depth-First Search']),
  P('binary-tree-maximum-path-sum', 'Binary Tree Maximum Path Sum', 'Hard', ['Tree', 'Dynamic Programming']),
  P('serialize-and-deserialize-binary-tree', 'Serialize and Deserialize Binary Tree', 'Hard', ['Tree', 'Design']),
  // Heap
  P('kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'Medium', ['Heap (Priority Queue)', 'Sorting']),
  P('find-median-from-data-stream', 'Find Median from Data Stream', 'Hard', ['Heap (Priority Queue)', 'Design']),
  // Backtracking
  P('subsets', 'Subsets', 'Medium', ['Backtracking', 'Bit Manipulation']),
  P('permutations', 'Permutations', 'Medium', ['Backtracking']),
  P('combination-sum', 'Combination Sum', 'Medium', ['Backtracking']),
  P('n-queens', 'N-Queens', 'Hard', ['Backtracking']),
  // Graphs
  P('number-of-islands', 'Number of Islands', 'Medium', ['Graph', 'Depth-First Search', 'Breadth-First Search']),
  P('course-schedule', 'Course Schedule', 'Medium', ['Graph', 'Topological Sort']),
  P('rotting-oranges', 'Rotting Oranges', 'Medium', ['Graph', 'Breadth-First Search']),
  P('redundant-connection', 'Redundant Connection', 'Medium', ['Graph', 'Union Find']),
  P('network-delay-time', 'Network Delay Time', 'Medium', ['Graph', 'Shortest Path']),
  P('word-ladder', 'Word Ladder', 'Hard', ['Graph', 'Breadth-First Search']),
  // Trie
  P('implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', 'Medium', ['Trie', 'Design']),
  P('word-search-ii', 'Word Search II', 'Hard', ['Trie', 'Backtracking']),
  // DP
  P('climbing-stairs', 'Climbing Stairs', 'Easy', ['Dynamic Programming']),
  P('house-robber', 'House Robber', 'Medium', ['Dynamic Programming']),
  P('coin-change', 'Coin Change', 'Medium', ['Dynamic Programming']),
  P('longest-increasing-subsequence', 'Longest Increasing Subsequence', 'Medium', ['Dynamic Programming', 'Binary Search']),
  P('longest-common-subsequence', 'Longest Common Subsequence', 'Medium', ['Dynamic Programming', 'String']),
  P('partition-equal-subset-sum', 'Partition Equal Subset Sum', 'Medium', ['Dynamic Programming']),
  P('edit-distance', 'Edit Distance', 'Medium', ['Dynamic Programming', 'String']),
  P('burst-balloons', 'Burst Balloons', 'Hard', ['Dynamic Programming']),
  // Greedy / intervals
  P('jump-game', 'Jump Game', 'Medium', ['Greedy', 'Dynamic Programming']),
  P('merge-intervals', 'Merge Intervals', 'Medium', ['Sorting', 'Greedy']),
  P('non-overlapping-intervals', 'Non-overlapping Intervals', 'Medium', ['Greedy', 'Sorting']),
  P('gas-station', 'Gas Station', 'Medium', ['Greedy']),
  // Bit / Math
  P('single-number', 'Single Number', 'Easy', ['Bit Manipulation']),
  P('counting-bits', 'Counting Bits', 'Easy', ['Bit Manipulation', 'Dynamic Programming']),
  P('pow-x-n', 'Pow(x, n)', 'Medium', ['Math', 'Recursion']),
];
