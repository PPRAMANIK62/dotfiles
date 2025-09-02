# Array Problems - Study Guide

## 🎯 Pattern Overview

Arrays are fundamental data structures that store elements in contiguous memory locations. Array problems often involve:

- **Two Pointers**: Using multiple pointers to traverse or manipulate arrays
- **Hash Maps**: For O(1) lookups and tracking elements
- **Prefix/Suffix Processing**: Building cumulative information
- **In-place Modifications**: Optimizing space usage

## 📚 Core Problems & Thought Process

### 1. Maximum Subarray Sum (Kadane's Algorithm)

**🤔 Problem Analysis:**

- Need to find contiguous subarray with maximum sum
- Brute force: Check all possible subarrays O(n³)
- Better: For each position, decide to start new or extend existing subarray

**💡 Key Insights:**

- At each position: `max(current_element, current_element + previous_sum)`
- If previous sum is negative, it won't help - start fresh
- Keep track of global maximum as we go

**🔍 Approach Steps:**

1. Initialize `maxSoFar` and `maxEndingHere` with first element
2. For each subsequent element:
   - Update `maxEndingHere = max(current, maxEndingHere + current)`
   - Update `maxSoFar = max(maxSoFar, maxEndingHere)`
3. Return `maxSoFar`

**⚠️ Edge Cases:**

- All negative numbers → return the least negative
- Empty array → handle based on problem requirements
- Single element → return that element

**🎯 Practice Hints:**

- Think about what "optimal substructure" means here
- Why does resetting when sum becomes negative work?
- Can you modify to return the actual subarray indices?

---

### 2. Merge Two Sorted Arrays

**🤔 Problem Analysis:**

- Two sorted arrays need to be merged into one
- Must maintain sorted order
- Often need to do in-place (modify first array)

**💡 Key Insights:**

- Merge from the END to avoid overwriting unprocessed elements
- Two pointers: one for each array
- Compare elements and place larger one at the end

**🔍 Approach Steps:**

1. Start from the end of both arrays
2. Compare elements and place larger one at the end of result
3. Move the corresponding pointer backward
4. Handle remaining elements from either array

**⚠️ Edge Cases:**

- One array is empty
- All elements in one array are larger/smaller
- Arrays of very different sizes

**🎯 Practice Hints:**

- Why merge from end instead of beginning?
- How would you handle if you can't modify the input arrays?
- What if arrays aren't sorted?

---

### 3. Rotate Array

**🤔 Problem Analysis:**

- Rotate array right by k positions
- Need to do in O(n) time and O(1) space
- k might be larger than array length

**💡 Key Insights:**

- Three-step reversal: reverse all → reverse first k → reverse rest
- Handle k > n using modulo: `k = k % n`
- Reversal is a powerful array manipulation technique

**🔍 Approach Steps:**

1. Handle edge cases: empty array, k=0
2. Normalize k: `k = k % n`
3. Reverse entire array
4. Reverse first k elements
5. Reverse remaining n-k elements

**⚠️ Edge Cases:**

- k = 0 or k = n (no rotation needed)
- k > n (use modulo)
- Single element array
- Empty array

**🎯 Practice Hints:**

- Trace through the three-step reversal with an example
- Can you rotate left using the same technique?
- What's the intuition behind why this works?

---

### 4. Two Sum

**🤔 Problem Analysis:**

- Find two numbers that add up to target
- Can't use same element twice
- Need to return indices (usually)

**💡 Key Insights:**

- For each element x, look for complement (target - x)
- Hash map provides O(1) lookup for complements
- Store elements as we iterate to avoid using same element twice

**🔍 Approach Steps:**

1. Create hash map to store number → index mapping
2. For each element:
   - Calculate complement = target - current
   - Check if complement exists in map
   - If yes, return indices
   - If no, add current element to map
3. Return empty if no solution

**⚠️ Edge Cases:**

- No solution exists
- Multiple valid solutions (return any one)
- Duplicate numbers in array
- Target is twice a number in array

**🎯 Practice Hints:**

- Why store in map as we go instead of pre-populating?
- How would you find ALL pairs instead of just one?
- What if array was sorted? (Two pointers approach)

---

### 5. Move Zeros to End

**🤔 Problem Analysis:**

- Move all zeros to end while maintaining relative order
- Must do in-place
- Non-zero elements keep their relative positions

**💡 Key Insights:**

- Two pointers: read pointer and write pointer
- Write pointer tracks where to place next non-zero element
- After placing non-zeros, fill rest with zeros

**🔍 Approach Steps:**

1. Use writeIndex = 0 for position to write next non-zero
2. Iterate through array with readIndex
3. When non-zero found, place at writeIndex and increment writeIndex
4. After loop, fill remaining positions with zeros

**⚠️ Edge Cases:**

- All zeros
- No zeros
- Single element
- Empty array

**🎯 Practice Hints:**

- Why use separate read/write pointers?
- How would you move zeros to beginning instead?
- Can you do it with swaps instead of overwriting?

---

### 6. Contains Duplicate

**🤔 Problem Analysis:**

- Check if any element appears more than once
- Need efficient lookup to check if element seen before
- Various follow-up questions possible

**💡 Key Insights:**

- Hash set provides O(1) average lookup
- Alternative: sort and check adjacent elements
- Size comparison trick: convert to set and compare sizes

**🔍 Approach Steps:**

1. Create hash set to track seen elements
2. For each element:
   - If already in set, return true
   - Otherwise, add to set
3. If loop completes, return false

**⚠️ Edge Cases:**

- Empty array (no duplicates)
- Single element (no duplicates)
- All elements same (has duplicates)

**🎯 Practice Hints:**

- What are the trade-offs between hash set vs sorting approaches?
- How would you find the duplicate element itself?
- What about duplicates within k distance?

---

### 7. Product of Array Except Self

**🤔 Problem Analysis:**

- For each position, need product of all OTHER elements
- Can't use division operator
- Must be O(n) time

**💡 Key Insights:**

- Result[i] = (product of elements left of i) × (product of elements right of i)
- Two passes: first for left products, second for right products
- Use result array to store left products, then multiply by right products

**🔍 Approach Steps:**

1. First pass: Fill result[i] with product of all elements to left of i
2. Second pass: Multiply result[i] by product of all elements to right of i
3. Use a variable to track right product as we go backward

**⚠️ Edge Cases:**

- Array contains zeros (affects all other positions)
- Multiple zeros (result is all zeros)
- Negative numbers (signs matter)
- Array with two elements

**🎯 Practice Hints:**

- Why can't we just calculate total product and divide?
- How do zeros affect the calculation?
- Can you trace through the two-pass approach step by step?

## 🧠 General Problem-Solving Framework

### Step 1: Understand the Problem

- What is the input format?
- What should the output be?
- Are there constraints on time/space complexity?
- What are the edge cases?

### Step 2: Identify the Pattern

- Is this a two-pointer problem?
- Do I need to track elements I've seen? (Hash map/set)
- Is there a mathematical relationship? (Prefix sums, products)
- Can I solve it in-place or do I need extra space?

### Step 3: Consider Approaches

- Brute force first (to understand the problem)
- Can I optimize with better data structures?
- Is there a mathematical insight that simplifies the problem?
- What are the time/space trade-offs?

### Step 4: Handle Edge Cases

- Empty array
- Single element
- All elements same
- Extreme values (very large/small numbers)
- Special values (zeros, negatives)

### Step 5: Optimize

- Can I reduce space complexity?
- Can I reduce the number of passes?
- Are there redundant operations?

## 🎯 Key Takeaways

1. **Two pointers** are extremely versatile for array problems
2. **Hash maps** provide fast lookups when you need to track seen elements
3. **In-place modifications** often require careful pointer management
4. **Edge cases** are crucial - always consider empty, single element, and extreme cases
5. **Mathematical insights** can often simplify complex-looking problems
6. **Space-time trade-offs** are common - understand when to choose which approach
