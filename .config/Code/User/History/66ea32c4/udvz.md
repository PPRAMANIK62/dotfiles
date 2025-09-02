# Operating Systems Concepts

This guide covers essential operating systems concepts for technical interviews with practical TypeScript implementations.

## Table of Contents

1. [Processes](#processes)
2. [Threads](#threads)
3. [Thread Synchronization Mechanisms](#thread-synchronization-mechanisms)
4. [Deadlock Detection and Prevention](#deadlock-detection-and-prevention)
5. [Scheduling Algorithms](#scheduling-algorithms)
6. [Memory Management](#memory-management)
7. [File Systems](#file-systems)
8. [Interview Questions](#interview-questions)

---

## Processes

**Definition**: A process is an instance of a program in execution, consisting of program code, data, and system resources.

**Process States**:

- **New**: Process is being created
- **Ready**: Process is waiting to be assigned to a processor
- **Running**: Instructions are being executed
- **Waiting**: Process is waiting for some event to occur
- **Terminated**: Process has finished execution

**Implementation Example**:

```typescript
enum ProcessState {
  NEW = "new",
  READY = "ready",
  RUNNING = "running",
  WAITING = "waiting",
  TERMINATED = "terminated",
}

interface ProcessControlBlock {
  pid: number;
  parentPid?: number;
  state: ProcessState;
  priority: number;
  programCounter: number;
  registers: Map<string, number>;
  memoryLimits: { base: number; limit: number };
  openFiles: string[];
  cpuTime: number;
  creationTime: Date;
  lastExecutionTime?: Date;
}

class Process {
  private pcb: ProcessControlBlock;
  private instructions: string[];
  private currentInstruction: number = 0;

  constructor(
    pid: number,
    instructions: string[],
    priority: number = 0,
    parentPid?: number
  ) {
    this.pcb = {
      pid,
      parentPid,
      state: ProcessState.NEW,
      priority,
      programCounter: 0,
      registers: new Map(),
      memoryLimits: { base: 0, limit: 1024 },
      openFiles: [],
      cpuTime: 0,
      creationTime: new Date(),
    };
    this.instructions = instructions;
  }

  // Process lifecycle methods
  start(): void {
    if (this.pcb.state === ProcessState.NEW) {
      this.pcb.state = ProcessState.READY;
      console.log(`Process ${this.pcb.pid}: NEW -> READY`);
    }
  }

  execute(timeSlice: number): { completed: boolean; blockedReason?: string } {
    if (
      this.pcb.state !== ProcessState.READY &&
      this.pcb.state !== ProcessState.RUNNING
    ) {
      throw new Error(`Cannot execute process in state: ${this.pcb.state}`);
    }

    this.pcb.state = ProcessState.RUNNING;
    this.pcb.lastExecutionTime = new Date();

    let executedTime = 0;

    while (
      executedTime < timeSlice &&
      this.currentInstruction < this.instructions.length
    ) {
      const instruction = this.instructions[this.currentInstruction];
      console.log(
        `Process ${this.pcb.pid}: Executing instruction ${this.currentInstruction}: ${instruction}`
      );

      // Simulate instruction execution
      const result = this.executeInstruction(instruction);

      if (result.blocked) {
        this.pcb.state = ProcessState.WAITING;
        console.log(
          `Process ${this.pcb.pid}: RUNNING -> WAITING (${result.reason})`
        );
        return { completed: false, blockedReason: result.reason };
      }

      this.currentInstruction++;
      this.pcb.programCounter = this.currentInstruction;
      executedTime += result.executionTime;
      this.pcb.cpuTime += result.executionTime;
    }

    if (this.currentInstruction >= this.instructions.length) {
      this.pcb.state = ProcessState.TERMINATED;
      console.log(`Process ${this.pcb.pid}: RUNNING -> TERMINATED`);
      return { completed: true };
    }

    // Time slice expired
    this.pcb.state = ProcessState.READY;
    console.log(
      `Process ${this.pcb.pid}: RUNNING -> READY (time slice expired)`
    );
    return { completed: false };
  }

  private executeInstruction(instruction: string): {
    executionTime: number;
    blocked: boolean;
    reason?: string;
  } {
    // Simulate different types of instructions
    if (instruction.startsWith("IO_")) {
      // I/O operation - process gets blocked
      return { executionTime: 1, blocked: true, reason: "I/O operation" };
    } else if (instruction.startsWith("SLEEP_")) {
      // Sleep operation
      const sleepTime = parseInt(instruction.split("_")[1]) || 100;
      return {
        executionTime: 1,
        blocked: true,
        reason: `sleep ${sleepTime}ms`,
      };
    } else if (instruction.startsWith("COMPUTE_")) {
      // CPU-intensive operation
      const computeTime = parseInt(instruction.split("_")[1]) || 10;
      return { executionTime: computeTime, blocked: false };
    } else {
      // Regular instruction
      return { executionTime: 1, blocked: false };
    }
  }

  unblock(): void {
    if (this.pcb.state === ProcessState.WAITING) {
      this.pcb.state = ProcessState.READY;
      console.log(`Process ${this.pcb.pid}: WAITING -> READY`);
    }
  }

  terminate(): void {
    this.pcb.state = ProcessState.TERMINATED;
    console.log(`Process ${this.pcb.pid}: -> TERMINATED`);
  }

  // Process creation (fork)
  fork(): Process {
    const childPid = Math.floor(Math.random() * 10000);
    const childProcess = new Process(
      childPid,
      [...this.instructions], // Copy instructions
      this.pcb.priority,
      this.pcb.pid
    );

    // Copy some parent state to child
    childProcess.pcb.registers = new Map(this.pcb.registers);
    childProcess.currentInstruction = this.currentInstruction;

    console.log(`Process ${this.pcb.pid}: Forked child process ${childPid}`);
    return childProcess;
  }

  // Getters
  getPid(): number {
    return this.pcb.pid;
  }
  getState(): ProcessState {
    return this.pcb.state;
  }
  getPriority(): number {
    return this.pcb.priority;
  }
  getCpuTime(): number {
    return this.pcb.cpuTime;
  }
  getParentPid(): number | undefined {
    return this.pcb.parentPid;
  }

  setPriority(priority: number): void {
    this.pcb.priority = priority;
  }

  getProcessInfo(): ProcessControlBlock {
    return { ...this.pcb };
  }
}

// Process Manager
class ProcessManager {
  private processes: Map<number, Process> = new Map();
  private readyQueue: Process[] = [];
  private waitingQueue: Process[] = [];
  private runningProcess: Process | null = null;
  private nextPid: number = 1;

  createProcess(instructions: string[], priority: number = 0): Process {
    const process = new Process(this.nextPid++, instructions, priority);
    this.processes.set(process.getPid(), process);
    process.start();
    this.readyQueue.push(process);
    this.sortReadyQueue();

    console.log(
      `Created process ${process.getPid()} with priority ${priority}`
    );
    return process;
  }

  schedule(): void {
    // If no process is running and ready queue has processes
    if (!this.runningProcess && this.readyQueue.length > 0) {
      this.runningProcess = this.readyQueue.shift()!;
    }

    if (this.runningProcess) {
      const result = this.runningProcess.execute(10); // 10ms time slice

      if (result.completed) {
        console.log(`Process ${this.runningProcess.getPid()} completed`);
        this.runningProcess = null;
      } else if (result.blockedReason) {
        this.waitingQueue.push(this.runningProcess);
        this.runningProcess = null;

        // Simulate unblocking after some time
        setTimeout(() => {
          this.unblockWaitingProcesses();
        }, 100);
      } else {
        // Time slice expired, move back to ready queue
        this.readyQueue.push(this.runningProcess);
        this.sortReadyQueue();
        this.runningProcess = null;
      }
    }
  }

  private unblockWaitingProcesses(): void {
    while (this.waitingQueue.length > 0) {
      const process = this.waitingQueue.shift()!;
      process.unblock();
      this.readyQueue.push(process);
    }
    this.sortReadyQueue();
  }

  private sortReadyQueue(): void {
    // Sort by priority (higher priority first)
    this.readyQueue.sort((a, b) => b.getPriority() - a.getPriority());
  }

  getSystemStatus(): {
    totalProcesses: number;
    readyProcesses: number;
    waitingProcesses: number;
    runningProcess: number | null;
    processDetails: ProcessControlBlock[];
  } {
    return {
      totalProcesses: this.processes.size,
      readyProcesses: this.readyQueue.length,
      waitingProcesses: this.waitingQueue.length,
      runningProcess: this.runningProcess?.getPid() || null,
      processDetails: Array.from(this.processes.values()).map((p) =>
        p.getProcessInfo()
      ),
    };
  }

  killProcess(pid: number): boolean {
    const process = this.processes.get(pid);
    if (!process) return false;

    process.terminate();

    // Remove from queues
    this.readyQueue = this.readyQueue.filter((p) => p.getPid() !== pid);
    this.waitingQueue = this.waitingQueue.filter((p) => p.getPid() !== pid);

    if (this.runningProcess?.getPid() === pid) {
      this.runningProcess = null;
    }

    this.processes.delete(pid);
    console.log(`Killed process ${pid}`);
    return true;
  }
}

// Usage example
function demonstrateProcesses() {
  const processManager = new ProcessManager();

  // Create some processes
  const process1 = processManager.createProcess(
    ["COMPUTE_5", "IO_READ", "COMPUTE_3", "SLEEP_50", "COMPUTE_2"],
    1
  );

  const process2 = processManager.createProcess(
    ["COMPUTE_10", "COMPUTE_5", "IO_WRITE", "COMPUTE_1"],
    2
  );

  const process3 = processManager.createProcess(
    ["COMPUTE_2", "COMPUTE_2", "COMPUTE_2"],
    0
  );

  // Simulate scheduling
  console.log("\n=== Starting Process Scheduling ===");

  const schedulingInterval = setInterval(() => {
    processManager.schedule();

    const status = processManager.getSystemStatus();
    if (
      status.totalProcesses === 0 ||
      (status.readyProcesses === 0 &&
        status.waitingProcesses === 0 &&
        !status.runningProcess)
    ) {
      console.log("\n=== All processes completed ===");
      console.log("Final system status:", status);
      clearInterval(schedulingInterval);
    }
  }, 50);

  // Stop after 5 seconds
  setTimeout(() => {
    clearInterval(schedulingInterval);
    console.log("\n=== Simulation ended ===");
    console.log("Final system status:", processManager.getSystemStatus());
  }, 5000);
}

// demonstrateProcesses();
```

**Key Process Concepts**:

1. **Process Creation**: Fork system call creates child processes
2. **Process Termination**: Normal completion or forced termination
3. **Context Switching**: Saving and restoring process state
4. **Process Communication**: Pipes, shared memory, message passing
5. **Process Hierarchy**: Parent-child relationships

**Interview Tips**:

- Understand the difference between processes and programs
- Know the process lifecycle and state transitions
- Be familiar with process creation mechanisms (fork, exec)
- Understand context switching overhead
- Know about zombie and orphan processes

---

## Threads

**Definition**: A thread is a lightweight process that shares memory space with other threads in the same process.

**Thread vs. Process**:

- Threads share memory, file descriptors, and other resources
- Processes have separate memory spaces
- Thread creation is faster than process creation
- Thread communication is easier but requires synchronization

**Implementation Example**:

```typescript
enum ThreadState {
  NEW = "new",
  RUNNABLE = "runnable",
  RUNNING = "running",
  BLOCKED = "blocked",
  TERMINATED = "terminated",
}

interface ThreadControlBlock {
  tid: number;
  state: ThreadState;
  priority: number;
  stackPointer: number;
  registers: Map<string, number>;
  cpuTime: number;
  creationTime: Date;
}

class Thread {
  private tcb: ThreadControlBlock;
  private task: () => Promise<void>;
  private isExecuting: boolean = false;

  constructor(tid: number, task: () => Promise<void>, priority: number = 0) {
    this.tcb = {
      tid,
      state: ThreadState.NEW,
      priority,
      stackPointer: 0,
      registers: new Map(),
      cpuTime: 0,
      creationTime: new Date(),
    };
    this.task = task;
  }

  async start(): Promise<void> {
    if (this.tcb.state !== ThreadState.NEW) {
      throw new Error(`Thread ${this.tcb.tid} is not in NEW state`);
    }

    this.tcb.state = ThreadState.RUNNABLE;
    console.log(`Thread ${this.tcb.tid}: NEW -> RUNNABLE`);
  }

  async run(): Promise<void> {
    if (this.tcb.state !== ThreadState.RUNNABLE) {
      throw new Error(`Thread ${this.tcb.tid} is not in RUNNABLE state`);
    }

    this.tcb.state = ThreadState.RUNNING;
    this.isExecuting = true;
    const startTime = Date.now();

    console.log(`Thread ${this.tcb.tid}: RUNNABLE -> RUNNING`);

    try {
      await this.task();
      this.tcb.state = ThreadState.TERMINATED;
      console.log(`Thread ${this.tcb.tid}: RUNNING -> TERMINATED`);
    } catch (error) {
      console.error(`Thread ${this.tcb.tid} error:`, error);
      this.tcb.state = ThreadState.TERMINATED;
    } finally {
      this.isExecuting = false;
      this.tcb.cpuTime += Date.now() - startTime;
    }
  }

  block(): void {
    if (this.tcb.state === ThreadState.RUNNING) {
      this.tcb.state = ThreadState.BLOCKED;
      console.log(`Thread ${this.tcb.tid}: RUNNING -> BLOCKED`);
    }
  }

  unblock(): void {
    if (this.tcb.state === ThreadState.BLOCKED) {
      this.tcb.state = ThreadState.RUNNABLE;
      console.log(`Thread ${this.tcb.tid}: BLOCKED -> RUNNABLE`);
    }
  }

  interrupt(): void {
    if (this.isExecuting) {
      this.tcb.state = ThreadState.RUNNABLE;
      console.log(`Thread ${this.tcb.tid}: RUNNING -> RUNNABLE (interrupted)`);
    }
  }

  // Getters
  getTid(): number {
    return this.tcb.tid;
  }
  getState(): ThreadState {
    return this.tcb.state;
  }
  getPriority(): number {
    return this.tcb.priority;
  }
  getCpuTime(): number {
    return this.tcb.cpuTime;
  }

  setPriority(priority: number): void {
    this.tcb.priority = priority;
  }

  getThreadInfo(): ThreadControlBlock {
    return { ...this.tcb };
  }
}

// Thread Pool implementation
class ThreadPool {
  private threads: Thread[] = [];
  private taskQueue: Array<() => Promise<void>> = [];
  private maxThreads: number;
  private activeThreads: number = 0;
  private nextTid: number = 1;

  constructor(maxThreads: number = 4) {
    this.maxThreads = maxThreads;
  }

  async submit(task: () => Promise<void>): Promise<void> {
    return new Promise((resolve, reject) => {
      const wrappedTask = async () => {
        try {
          await task();
          resolve();
        } catch (error) {
          reject(error);
        }
      };

      if (this.activeThreads < this.maxThreads) {
        this.executeTask(wrappedTask);
      } else {
        this.taskQueue.push(wrappedTask);
      }
    });
  }

  private async executeTask(task: () => Promise<void>): Promise<void> {
    this.activeThreads++;
    const thread = new Thread(this.nextTid++, task);
    this.threads.push(thread);

    await thread.start();

    try {
      await thread.run();
    } finally {
      this.activeThreads--;

      // Execute next task from queue
      if (this.taskQueue.length > 0) {
        const nextTask = this.taskQueue.shift()!;
        this.executeTask(nextTask);
      }
    }
  }

  async shutdown(): Promise<void> {
    // Wait for all active threads to complete
    while (this.activeThreads > 0) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    console.log("Thread pool shutdown complete");
  }

  getStatus(): {
    activeThreads: number;
    queuedTasks: number;
    totalThreadsCreated: number;
  } {
    return {
      activeThreads: this.activeThreads,
      queuedTasks: this.taskQueue.length,
      totalThreadsCreated: this.threads.length,
    };
  }
}

// Producer-Consumer example with threads
class ProducerConsumerExample {
  private buffer: number[] = [];
  private maxBufferSize: number = 5;
  private produced: number = 0;
  private consumed: number = 0;

  async producer(id: number, itemCount: number): Promise<void> {
    for (let i = 0; i < itemCount; i++) {
      // Wait if buffer is full
      while (this.buffer.length >= this.maxBufferSize) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      const item = ++this.produced;
      this.buffer.push(item);
      console.log(
        `Producer ${id}: Produced item ${item}, buffer size: ${this.buffer.length}`
      );

      // Simulate production time
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 100));
    }
  }

  async consumer(id: number, itemCount: number): Promise<void> {
    for (let i = 0; i < itemCount; i++) {
      // Wait if buffer is empty
      while (this.buffer.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      const item = this.buffer.shift()!;
      this.consumed++;
      console.log(
        `Consumer ${id}: Consumed item ${item}, buffer size: ${this.buffer.length}`
      );

      // Simulate consumption time
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 150));
    }
  }

  getStats(): { produced: number; consumed: number; bufferSize: number } {
    return {
      produced: this.produced,
      consumed: this.consumed,
      bufferSize: this.buffer.length,
    };
  }
}

// Usage example
async function demonstrateThreads() {
  console.log("=== Thread Pool Demo ===");

  const threadPool = new ThreadPool(3);

  // Submit various tasks
  const tasks = [
    () =>
      new Promise<void>((resolve) => {
        console.log("Task 1: CPU intensive work");
        setTimeout(resolve, 200);
      }),
    () =>
      new Promise<void>((resolve) => {
        console.log("Task 2: I/O operation");
        setTimeout(resolve, 300);
      }),
    () =>
      new Promise<void>((resolve) => {
        console.log("Task 3: Quick task");
        setTimeout(resolve, 100);
      }),
    () =>
      new Promise<void>((resolve) => {
        console.log("Task 4: Another task");
        setTimeout(resolve, 250);
      }),
    () =>
      new Promise<void>((resolve) => {
        console.log("Task 5: Final task");
        setTimeout(resolve, 150);
      }),
  ];

  // Submit all tasks
  const promises = tasks.map((task) => threadPool.submit(task));

  // Monitor status
  const statusInterval = setInterval(() => {
    console.log("Thread pool status:", threadPool.getStatus());
  }, 100);

  // Wait for all tasks to complete
  await Promise.all(promises);

  clearInterval(statusInterval);
  await threadPool.shutdown();

  console.log("\n=== Producer-Consumer Demo ===");

  const example = new ProducerConsumerExample();
  const threadPool2 = new ThreadPool(4);

  // Start producers and consumers
  const producerConsumerTasks = [
    () => example.producer(1, 5),
    () => example.producer(2, 3),
    () => example.consumer(1, 4),
    () => example.consumer(2, 4),
  ];

  const pcPromises = producerConsumerTasks.map((task) =>
    threadPool2.submit(task)
  );

  // Monitor stats
  const statsInterval = setInterval(() => {
    console.log("Producer-Consumer stats:", example.getStats());
  }, 200);

  await Promise.all(pcPromises);

  clearInterval(statsInterval);
  await threadPool2.shutdown();

  console.log("Final stats:", example.getStats());
}

// demonstrateThreads();
```

**Key Thread Concepts**:

1. **Thread Creation**: Lightweight compared to processes
2. **Thread Scheduling**: Preemptive and cooperative scheduling
3. **Thread Synchronization**: Critical for shared resource access
4. **Thread Communication**: Shared memory, easier than process communication
5. **Thread Safety**: Ensuring correct behavior in concurrent execution

---

## Interview Questions

### Common Questions

1. **Q: What's the difference between a process and a thread?**
   A: Processes have separate memory spaces and are heavyweight; threads share memory within a process and are lightweight.

2. **Q: What is context switching and why is it expensive?**
   A: Context switching is saving and restoring process/thread state. It's expensive due to CPU cache invalidation and memory management overhead.

3. **Q: How does the operating system schedule processes?**
   A: Using scheduling algorithms like round-robin, priority-based, or fair-share scheduling to allocate CPU time.

4. **Q: What are the different process states?**
   A: New, Ready, Running, Waiting/Blocked, and Terminated.

5. **Q: How do threads communicate with each other?**
   A: Through shared memory, message passing, or synchronization primitives like mutexes and semaphores.

### Advanced Questions

1. **Q: How would you implement a thread-safe singleton?**
2. **Q: What are the challenges of multi-threaded programming?**
3. **Q: How does virtual memory work with processes?**
4. **Q: What is the difference between user-level and kernel-level threads?**
5. **Q: How do you handle race conditions in concurrent programming?**
   **A**: Use synchronization mechanisms like mutexes, semaphores, or atomic operations. Implement proper locking strategies, avoid shared mutable state when possible, and use thread-safe data structures.

---

## Thread Synchronization Mechanisms

**Definition**: Mechanisms to coordinate access to shared resources among multiple threads to prevent race conditions and ensure data consistency.

### Critical Section Problem

**Definition**: A segment of code that accesses shared resources and must not be executed by more than one thread at a time.

**Requirements for Solution**:

1. **Mutual Exclusion**: Only one thread in critical section at a time
2. **Progress**: If no thread is in critical section, selection cannot be postponed indefinitely
3. **Bounded Waiting**: Limit on number of times other threads can enter critical section after a thread requests entry

**Race Condition**: When multiple threads access shared data simultaneously and the outcome depends on timing.

### Mutex (Mutual Exclusion)

**Concept**: Binary semaphore that provides exclusive access to a resource.

**Key Properties**:

- Only one thread can hold the mutex at a time
- Thread that locks mutex must unlock it
- Provides mutual exclusion for critical sections
- Can lead to deadlock if not used carefully

**Use Cases**:

- Protecting shared data structures
- Ensuring atomic operations
- Implementing critical sections
- Resource allocation

### Semaphore

**Definition**: Signaling mechanism that controls access to a resource pool.

**Types**:

1. **Binary Semaphore**: Can have values 0 or 1 (similar to mutex)
2. **Counting Semaphore**: Can have any non-negative integer value

**Operations**:

- **Wait (P)**: Decrements semaphore value, blocks if value becomes negative
- **Signal (V)**: Increments semaphore value, wakes up waiting thread if any

**Use Cases**:

- Resource pooling (database connections, thread pools)
- Producer-consumer problems
- Controlling access to limited resources
- Implementing barriers

### Monitor

**Definition**: High-level synchronization construct that encapsulates shared data and procedures.

**Components**:

- Shared data
- Procedures that operate on shared data
- Synchronization code
- Condition variables

**Advantages**:

- Automatic mutual exclusion
- Structured approach to synchronization
- Reduces programming errors
- Built into some programming languages (Java synchronized methods)

### Condition Variables

**Purpose**: Allow threads to wait for certain conditions to become true.

**Operations**:

- **Wait**: Release mutex and block until signaled
- **Signal**: Wake up one waiting thread
- **Broadcast**: Wake up all waiting threads

**Usage Pattern**:

```
lock(mutex)
while (!condition) {
    wait(condition_variable, mutex)
}
// Critical section
unlock(mutex)
```

### Deadlock

**Definition**: Situation where two or more threads are blocked forever, waiting for each other.

**Necessary Conditions (Coffman Conditions)**:

1. **Mutual Exclusion**: Resources cannot be shared
2. **Hold and Wait**: Thread holds resources while waiting for others
3. **No Preemption**: Resources cannot be forcibly taken away
4. **Circular Wait**: Circular chain of threads waiting for resources

**Deadlock Prevention**:

- **Eliminate Mutual Exclusion**: Use lock-free algorithms
- **Eliminate Hold and Wait**: Acquire all resources at once
- **Allow Preemption**: Force release of resources
- **Eliminate Circular Wait**: Order resources, acquire in order

**Deadlock Avoidance**:

- **Banker's Algorithm**: Check if resource allocation leads to safe state
- **Resource Allocation Graph**: Detect cycles in resource allocation

**Deadlock Detection and Recovery**:

- Periodically check for deadlocks
- Terminate one or more threads
- Preempt resources from threads
- Rollback thread execution

### Livelock

**Definition**: Threads are not blocked but continuously change state in response to other threads without making progress.

**Example**: Two people trying to pass each other in a hallway, both stepping in the same direction repeatedly.

**Solutions**:

- Introduce randomness in retry attempts
- Use exponential backoff
- Implement priority-based resolution

### Starvation

**Definition**: Thread is perpetually denied access to resources it needs.

**Causes**:

- Unfair scheduling algorithms
- Priority inversion
- Resource allocation policies

**Solutions**:

- Fair scheduling algorithms
- Priority inheritance
- Aging mechanisms
- Resource reservation

---

## Deadlock Detection and Prevention

### Deadlock Detection Algorithms

#### Wait-for Graph Algorithm

**For Single Instance Resources**:

- Create directed graph where nodes are processes
- Edge from P1 to P2 if P1 waits for resource held by P2
- Deadlock exists if cycle is detected

**Algorithm**:

1. Maintain wait-for graph
2. Periodically check for cycles
3. If cycle found, deadlock exists
4. Select victim process for termination

#### Resource Allocation Graph

**Components**:

- Process nodes (circles)
- Resource nodes (rectangles)
- Request edges (process → resource)
- Assignment edges (resource → process)

**Deadlock Detection**:

- If graph has no cycles: no deadlock
- If graph has cycles: deadlock may exist
- For single instance resources: cycle = deadlock
- For multiple instances: need additional analysis

### Banker's Algorithm

**Purpose**: Deadlock avoidance algorithm for multiple instances of resources.

**Data Structures**:

- **Available**: Available instances of each resource type
- **Max**: Maximum demand of each process
- **Allocation**: Currently allocated resources to each process
- **Need**: Remaining resource need of each process

**Safety Algorithm**:

1. Find process whose need ≤ available
2. Assume it completes and releases resources
3. Repeat until all processes complete (safe) or no process can complete (unsafe)

**Resource Request Algorithm**:

1. Check if request ≤ need
2. Check if request ≤ available
3. Tentatively allocate resources
4. Run safety algorithm
5. If safe, grant request; otherwise, deny

### Prevention Strategies

#### Resource Ordering

**Concept**: Assign unique numbers to resources, acquire in ascending order.

**Advantages**:

- Simple to implement
- Guarantees no circular wait
- No runtime overhead

**Disadvantages**:

- May reduce concurrency
- Requires knowledge of all resources
- May not be practical for dynamic systems

#### Timeout-Based Prevention

**Concept**: Set maximum wait time for resource acquisition.

**Implementation**:

- Thread waits for resource with timeout
- If timeout expires, release held resources and retry
- Prevents indefinite waiting

**Trade-offs**:

- May cause unnecessary restarts
- Difficult to choose optimal timeout
- May reduce system throughput

---

## Scheduling Algorithms

### Process Scheduling Concepts

**Scheduling Criteria**:

- **CPU Utilization**: Percentage of time CPU is busy
- **Throughput**: Number of processes completed per time unit
- **Turnaround Time**: Time from submission to completion
- **Waiting Time**: Time spent waiting in ready queue
- **Response Time**: Time from request to first response

**Preemptive vs Non-preemptive**:

- **Preemptive**: OS can interrupt running process
- **Non-preemptive**: Process runs until completion or blocks

### First-Come, First-Served (FCFS)

**Algorithm**: Processes executed in order of arrival.

**Characteristics**:

- Non-preemptive
- Simple to implement
- Fair in terms of arrival order
- Poor average waiting time

**Convoy Effect**: Short processes wait for long processes to complete.

**Use Cases**:

- Batch processing systems
- Simple embedded systems
- When fairness is more important than efficiency

### Shortest Job First (SJF)

**Algorithm**: Execute process with shortest CPU burst time first.

**Types**:

- **Non-preemptive SJF**: Once started, process runs to completion
- **Preemptive SJF (SRTF)**: Can preempt if shorter job arrives

**Characteristics**:

- Optimal for minimizing average waiting time
- Requires knowledge of burst times
- May cause starvation of long processes

**Prediction Methods**:

- Exponential averaging of previous burst times
- Static estimation based on process type
- User-provided estimates

### Round Robin (RR)

**Algorithm**: Each process gets fixed time slice (quantum) in circular order.

**Key Parameter**: Time quantum (q)

- Small q: High overhead, good response time
- Large q: Approaches FCFS
- Optimal q: Usually 10-100 milliseconds

**Characteristics**:

- Preemptive
- Fair allocation of CPU time
- Good response time for interactive systems
- Performance depends on time quantum

**Variations**:

- **Multilevel Queue**: Different queues for different process types
- **Multilevel Feedback Queue**: Processes can move between queues

### Priority Scheduling

**Algorithm**: Execute process with highest priority first.

**Priority Assignment**:

- **Static**: Priority assigned at creation, never changes
- **Dynamic**: Priority changes based on behavior

**Problems**:

- **Starvation**: Low-priority processes may never execute
- **Priority Inversion**: High-priority process waits for low-priority process

**Solutions**:

- **Aging**: Gradually increase priority of waiting processes
- **Priority Inheritance**: Temporarily boost priority of blocking process

### Multilevel Feedback Queue

**Concept**: Multiple queues with different priorities and time quanta.

**Characteristics**:

- Processes start in highest priority queue
- Move to lower priority queue if they use full time quantum
- I/O bound processes stay in high priority queues
- CPU bound processes move to lower priority queues

**Advantages**:

- Adapts to process behavior
- Good response time for interactive processes
- Efficient CPU utilization

**Parameters**:

- Number of queues
- Scheduling algorithm for each queue
- Method to determine when to upgrade/downgrade process
- Method to determine which queue a new process enters

---

## Memory Management

### Memory Hierarchy

**Levels** (from fastest to slowest):

1. **CPU Registers**: Fastest, smallest capacity
2. **Cache Memory**: L1, L2, L3 caches
3. **Main Memory (RAM)**: Primary storage
4. **Secondary Storage**: Hard drives, SSDs
5. **Tertiary Storage**: Optical disks, tape drives

**Principles**:

- **Locality of Reference**: Programs tend to access nearby memory locations
- **Temporal Locality**: Recently accessed items likely to be accessed again
- **Spatial Locality**: Items near recently accessed items likely to be accessed

### Virtual Memory

**Definition**: Memory management technique that provides illusion of large, contiguous memory space.

**Benefits**:

- Programs can be larger than physical memory
- Multiple programs can run simultaneously
- Memory protection between processes
- Simplified memory allocation

**Implementation**:

- **Paging**: Divide memory into fixed-size pages
- **Segmentation**: Divide memory into variable-size segments
- **Segmented Paging**: Combination of both approaches

### Paging

**Concept**: Divide virtual memory into fixed-size pages and physical memory into frames.

**Components**:

- **Page Table**: Maps virtual pages to physical frames
- **Translation Lookaside Buffer (TLB)**: Cache for page table entries
- **Page Fault Handler**: Handles references to non-resident pages

**Address Translation**:

1. Extract page number and offset from virtual address
2. Look up page number in page table
3. Get frame number from page table entry
4. Combine frame number with offset for physical address

**Page Replacement Algorithms**:

#### FIFO (First-In, First-Out)

- Replace oldest page in memory
- Simple to implement
- May suffer from Belady's anomaly
- Poor performance in practice

#### LRU (Least Recently Used)

- Replace page that hasn't been used for longest time
- Good performance
- Expensive to implement exactly
- Approximations used in practice

#### Clock Algorithm (Second Chance)

- Circular list of pages with reference bits
- Give pages second chance if recently referenced
- Approximation of LRU
- Good balance of performance and implementation cost

#### Optimal (MIN)

- Replace page that will be referenced farthest in future
- Theoretical optimal algorithm
- Impossible to implement (requires future knowledge)
- Used as benchmark for other algorithms

### Segmentation

**Concept**: Divide program into logical segments (code, data, stack, heap).

**Advantages**:

- Reflects program structure
- Easy to share code segments
- Protection at segment level
- Dynamic segment sizing

**Disadvantages**:

- External fragmentation
- Complex memory allocation
- Variable segment sizes

**Segment Table**:

- Base address of segment
- Limit (size) of segment
- Protection bits (read, write, execute)

### Memory Allocation Strategies

#### Contiguous Allocation

**Fixed Partitioning**:

- Divide memory into fixed-size partitions
- Simple but inflexible
- Internal fragmentation

**Dynamic Partitioning**:

- Allocate exactly what process needs
- External fragmentation
- Compaction needed periodically

**Allocation Algorithms**:

- **First Fit**: Allocate first hole large enough
- **Best Fit**: Allocate smallest hole large enough
- **Worst Fit**: Allocate largest hole
- **Next Fit**: Start search from last allocation point

#### Non-contiguous Allocation

**Paging**:

- No external fragmentation
- Small internal fragmentation
- Complex address translation

**Segmentation**:

- No internal fragmentation
- External fragmentation possible
- Reflects program structure

---

## File Systems

### File System Concepts

**File**: Named collection of related information stored on secondary storage.

**File Attributes**:

- **Name**: Human-readable identifier
- **Type**: File format or content type
- **Size**: Current file size in bytes
- **Location**: Pointer to device and location on device
- **Protection**: Access control information
- **Time stamps**: Creation, last access, last modification

**File Operations**:

- **Create**: Allocate space, create directory entry
- **Open**: Prepare file for access, return file handle
- **Read**: Transfer data from file to memory
- **Write**: Transfer data from memory to file
- **Seek**: Move file pointer to specific position
- **Close**: Release file handle and resources
- **Delete**: Remove file and free space

### Directory Structure

**Single-Level Directory**:

- All files in one directory
- Simple but limited
- Naming conflicts

**Two-Level Directory**:

- Separate directory for each user
- Solves naming conflicts
- Limited organization

**Tree-Structured Directory**:

- Hierarchical organization
- Efficient searching
- Grouping capability
- Current directory concept

**Acyclic Graph Directory**:

- Allows sharing of files/directories
- Links (hard links, symbolic links)
- More complex but flexible

### File Allocation Methods

#### Contiguous Allocation

**Concept**: Allocate consecutive blocks for each file.

**Advantages**:

- Simple implementation
- Excellent performance for sequential access
- Minimal seek time

**Disadvantages**:

- External fragmentation
- Difficult to grow files
- Need to know file size in advance

#### Linked Allocation

**Concept**: Each block contains pointer to next block.

**Advantages**:

- No external fragmentation
- Files can grow dynamically
- Simple implementation

**Disadvantages**:

- Poor random access performance
- Extra space for pointers
- Reliability issues (broken links)

#### Indexed Allocation

**Concept**: Index block contains pointers to all file blocks.

**Advantages**:

- Good random access
- No external fragmentation
- Dynamic file growth

**Disadvantages**:

- Extra space for index blocks
- Complex for small files
- Multiple levels needed for large files

**Variations**:

- **Single-level index**: Direct pointers to data blocks
- **Multi-level index**: Index blocks point to other index blocks
- **Combined scheme**: Mix of direct, single indirect, double indirect pointers

### File System Implementation

#### Boot Block

- Contains bootstrap loader
- First block of file system
- Loads operating system

#### Superblock

- Contains file system metadata
- Block size, number of blocks
- Free block information
- Root directory location

#### Free Space Management

**Bit Vector (Bitmap)**:

- One bit per block
- 0 = free, 1 = allocated
- Easy to find contiguous free blocks
- Space overhead for large disks

**Linked List**:

- Link free blocks together
- No space overhead
- Difficult to find contiguous blocks

**Grouping**:

- Store addresses of free blocks in first free block
- Reduces disk I/O
- Good for large allocations

**Counting**:

- Store address and count of contiguous free blocks
- Efficient for contiguous allocation
- Compact representation

#### Directory Implementation

**Linear List**:

- Simple linked list of file names
- Easy to implement
- Slow for large directories

**Hash Table**:

- Hash file name to directory entry
- Fast access
- Fixed size limitations

**B+ Trees**:

- Balanced tree structure
- Good for large directories
- Maintains sorted order

### File System Performance

**Caching**:

- Buffer cache for recently accessed blocks
- Write-through vs. write-back policies
- Cache replacement algorithms

**Read-Ahead**:

- Anticipate sequential access patterns
- Prefetch blocks before they're requested
- Improves sequential access performance

**Delayed Writes**:

- Batch multiple writes to same block
- Reduce disk I/O
- Risk of data loss on system crash

**Log-Structured File Systems**:

- Write all changes to log
- Convert random writes to sequential writes
- Good for write-intensive workloads

---

## Interview Questions

### Process and Thread Management

16. **Q: What's the difference between a process and a thread?**
    **A**: Process has separate memory space, threads share memory within a process. Process creation is expensive, thread creation is lightweight. Processes communicate via IPC, threads communicate via shared memory. Process crash doesn't affect others, thread crash can affect entire process.

17. **Q: Explain the process lifecycle and state transitions.**
    **A**: New → Ready → Running → Waiting/Blocked → Terminated. Process starts in New state, moves to Ready when loaded, Running when scheduled, Waiting when blocked for I/O, and Terminated when finished.

18. **Q: How does context switching work and why is it expensive?**
    **A**: Context switching saves current process state (registers, PC, stack pointer) and loads new process state. It's expensive due to: CPU cache invalidation, TLB flush, memory management unit updates, and kernel overhead.

19. **Q: What is a race condition and how do you prevent it?**
    **A**: Race condition occurs when multiple threads access shared data simultaneously and outcome depends on timing. Prevention: use synchronization primitives (mutex, semaphore), atomic operations, or eliminate shared mutable state.

20. **Q: Explain different thread synchronization mechanisms.**
    **A**:
    - Mutex: Binary lock for mutual exclusion
    - Semaphore: Counting mechanism for resource pools
    - Condition Variables: Wait for specific conditions
    - Monitors: High-level synchronization construct
    - Atomic Operations: Hardware-supported indivisible operations

### Memory Management

21. **Q: How does virtual memory work?**
    **A**: Virtual memory provides illusion of large, contiguous memory space using paging/segmentation. Virtual addresses are translated to physical addresses via page tables. Pages can be swapped to disk when physical memory is full.

22. **Q: Explain different page replacement algorithms.**
    **A**:

    - FIFO: Replace oldest page (simple but may have Belady's anomaly)
    - LRU: Replace least recently used (good performance, expensive)
    - Clock: Approximation of LRU using reference bits
    - Optimal: Replace page used farthest in future (theoretical)

23. **Q: What causes thrashing and how do you prevent it?**
    **A**: Thrashing occurs when system spends more time swapping pages than executing processes. Caused by insufficient physical memory. Prevention: increase memory, reduce multiprogramming level, use working set model, or implement page fault frequency algorithm.

24. **Q: Explain internal vs external fragmentation.**
    **A**: Internal fragmentation: wasted space within allocated memory blocks. External fragmentation: free memory scattered in small, unusable pieces. Paging has internal fragmentation, dynamic partitioning has external fragmentation.

### File Systems and I/O

25. **Q: Compare different file allocation methods.**
    **A**:

    - Contiguous: Fast sequential access, external fragmentation
    - Linked: No fragmentation, poor random access
    - Indexed: Good random access, space overhead for index blocks

26. **Q: How do file systems handle crash recovery?**
    **A**: Journaling file systems log changes before applying them. After crash, replay journal to restore consistency. Copy-on-write file systems create new versions instead of modifying in place. Checksums detect corruption.

27. **Q: Explain different disk scheduling algorithms.**
    **A**:
    - FCFS: Service requests in arrival order
    - SSTF: Shortest seek time first
    - SCAN: Elevator algorithm, sweep across disk
    - C-SCAN: Circular scan, return to beginning
    - LOOK: SCAN but only go to last request

### Deadlocks and Synchronization

28. **Q: What are the necessary conditions for deadlock?**
    **A**: Coffman conditions: (1) Mutual exclusion, (2) Hold and wait, (3) No preemption, (4) Circular wait. All four must be present for deadlock to occur.

29. **Q: How does the Banker's algorithm work?**
    **A**: Deadlock avoidance algorithm that checks if resource allocation leads to safe state. Maintains Available, Max, Allocation, and Need matrices. Before granting request, simulates allocation and runs safety algorithm to ensure system remains in safe state.

30. **Q: Explain priority inversion and its solutions.**
    **A**: High-priority task waits for low-priority task holding required resource, while medium-priority tasks run. Solutions: Priority inheritance (boost blocking task's priority), Priority ceiling (tasks inherit highest priority of resources they might lock).

**Definition**: Mechanisms to coordinate access to shared resources among multiple threads to prevent race conditions and ensure data consistency.

### Mutex (Mutual Exclusion)

**Definition**: A locking mechanism that allows only one thread to access a resource at a time.

````typescript
class Mutex {
  private locked: boolean = false;
  private waitingQueue: Array<() => void> = [];

  async lock(): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.locked) {
        this.locked = true;
        resolve();
      } else {
        this.waitingQueue.push(resolve);
      }
    });
  }

  unlock(): void {
    if (!this.locked) {
      throw new Error('Mutex is not locked');
    }

    if (this.waitingQueue.length > 0) {
      const nextWaiter = this.waitingQueue.shift()!;
      nextWaiter();
    } else {
      this.locked = false;
    }
  }

  isLocked(): boolean {
    return this.locked;
  }

  // Try to acquire lock without blocking
  tryLock(): boolean {
    if (!this.locked) {
      this.locked = true;
      return true;
    }
    return false;
  }
}

// Bank Account example with Mutex
class BankAccount {
  private balance: number;
  private mutex: Mutex = new Mutex();
  private transactionHistory: Array<{ type: string; amount: number; timestamp: Date; threadId: string }> = [];

  constructor(initialBalance: number) {
    this.balance = initialBalance;
  }

  async deposit(amount: number, threadId: string): Promise<void> {
    await this.mutex.lock();
    try {
      console.log(`Thread ${threadId}: Depositing ${amount}`);
      const oldBalance = this.balance;

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 50));

      this.balance += amount;
      this.transactionHistory.push({
        type: 'deposit',
        amount,
        timestamp: new Date(),
        threadId
      });

      console.log(`Thread ${threadId}: Deposit complete. Balance: ${oldBalance} -> ${this.balance}`);
    } finally {
      this.mutex.unlock();
    }
  }

  async withdraw(amount: number, threadId: string): Promise<boolean> {
    await this.mutex.lock();
    try {
      console.log(`Thread ${threadId}: Attempting to withdraw ${amount}`);

      if (this.balance >= amount) {
        const oldBalance = this.balance;

        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 50));

        this.balance -= amount;
        this.transactionHistory.push({
          type: 'withdrawal',
          amount,
          timestamp: new Date(),
          threadId
        });

        console.log(`Thread ${threadId}: Withdrawal complete. Balance: ${oldBalance} -> ${this.balance}`);
        return true;
      } else {
        console.log(`Thread ${threadId}: Insufficient funds. Balance: ${this.balance}, Requested: ${amount}`);
        return false;
      }
    } finally {
      this.mutex.unlock();
    }
  }

  async getBalance(): Promise<number> {
    await this.mutex.lock();
    try {
      return this.balance;
    } finally {
      this.mutex.unlock();
    }
  }

  getTransactionHistory(): typeof this.transactionHistory {
    return [...this.transactionHistory];
  }
}

### Semaphore

**Definition**: A signaling mechanism that controls access to a resource pool with a specified capacity.

```typescript
class Semaphore {
  private permits: number;
  private waitingQueue: Array<() => void> = [];

  constructor(permits: number) {
    if (permits < 0) {
      throw new Error('Permits cannot be negative');
    }
    this.permits = permits;
  }

  async acquire(): Promise<void> {
    return new Promise<void>((resolve) => {
      if (this.permits > 0) {
        this.permits--;
        resolve();
      } else {
        this.waitingQueue.push(resolve);
      }
    });
  }

  release(): void {
    if (this.waitingQueue.length > 0) {
      const nextWaiter = this.waitingQueue.shift()!;
      nextWaiter();
    } else {
      this.permits++;
    }
  }

  tryAcquire(): boolean {
    if (this.permits > 0) {
      this.permits--;
      return true;
    }
    return false;
  }

  availablePermits(): number {
    return this.permits;
  }

  getQueueLength(): number {
    return this.waitingQueue.length;
  }
}

// Database Connection Pool example
class DatabaseConnectionPool {
  private connections: Array<{ id: number; inUse: boolean }> = [];
  private semaphore: Semaphore;
  private maxConnections: number;

  constructor(maxConnections: number) {
    this.maxConnections = maxConnections;
    this.semaphore = new Semaphore(maxConnections);

    // Initialize connections
    for (let i = 0; i < maxConnections; i++) {
      this.connections.push({ id: i + 1, inUse: false });
    }
  }

  async getConnection(clientId: string): Promise<number> {
    console.log(`Client ${clientId}: Requesting database connection`);

    await this.semaphore.acquire();

    // Find available connection
    const connection = this.connections.find(conn => !conn.inUse);
    if (!connection) {
      throw new Error('No available connections (this should not happen)');
    }

    connection.inUse = true;
    console.log(`Client ${clientId}: Acquired connection ${connection.id}`);

    return connection.id;
  }

  releaseConnection(connectionId: number, clientId: string): void {
    const connection = this.connections.find(conn => conn.id === connectionId);
    if (!connection || !connection.inUse) {
      throw new Error(`Connection ${connectionId} is not in use`);
    }

    connection.inUse = false;
    this.semaphore.release();

    console.log(`Client ${clientId}: Released connection ${connectionId}`);
  }

  getStatus(): {
    totalConnections: number;
    availableConnections: number;
    waitingClients: number;
  } {
    return {
      totalConnections: this.maxConnections,
      availableConnections: this.semaphore.availablePermits(),
      waitingClients: this.semaphore.getQueueLength()
    };
  }
}

### Condition Variables

**Definition**: Allow threads to wait for certain conditions to become true and signal other threads when conditions change.

```typescript
class ConditionVariable {
  private waitingThreads: Array<() => void> = [];

  async wait(mutex: Mutex): Promise<void> {
    return new Promise<void>((resolve) => {
      this.waitingThreads.push(resolve);
      mutex.unlock(); // Release mutex while waiting

      // When signaled, re-acquire mutex
      resolve = () => {
        mutex.lock().then(() => resolve());
      };
    });
  }

  signal(): void {
    if (this.waitingThreads.length > 0) {
      const waiter = this.waitingThreads.shift()!;
      waiter();
    }
  }

  signalAll(): void {
    const waiters = [...this.waitingThreads];
    this.waitingThreads = [];
    waiters.forEach(waiter => waiter());
  }

  getWaitingCount(): number {
    return this.waitingThreads.length;
  }
}

// Producer-Consumer with Condition Variables
class ProducerConsumerBuffer<T> {
  private buffer: T[] = [];
  private maxSize: number;
  private mutex: Mutex = new Mutex();
  private notEmpty: ConditionVariable = new ConditionVariable();
  private notFull: ConditionVariable = new ConditionVariable();

  constructor(maxSize: number) {
    this.maxSize = maxSize;
  }

  async produce(item: T, producerId: string): Promise<void> {
    await this.mutex.lock();

    try {
      // Wait while buffer is full
      while (this.buffer.length >= this.maxSize) {
        console.log(`Producer ${producerId}: Buffer full, waiting...`);
        await this.notFull.wait(this.mutex);
      }

      this.buffer.push(item);
      console.log(`Producer ${producerId}: Produced item, buffer size: ${this.buffer.length}`);

      // Signal that buffer is not empty
      this.notEmpty.signal();
    } finally {
      this.mutex.unlock();
    }
  }

  async consume(consumerId: string): Promise<T> {
    await this.mutex.lock();

    try {
      // Wait while buffer is empty
      while (this.buffer.length === 0) {
        console.log(`Consumer ${consumerId}: Buffer empty, waiting...`);
        await this.notEmpty.wait(this.mutex);
      }

      const item = this.buffer.shift()!;
      console.log(`Consumer ${consumerId}: Consumed item, buffer size: ${this.buffer.length}`);

      // Signal that buffer is not full
      this.notFull.signal();

      return item;
    } finally {
      this.mutex.unlock();
    }
  }

  getStatus(): { size: number; maxSize: number; waitingProducers: number; waitingConsumers: number } {
    return {
      size: this.buffer.length,
      maxSize: this.maxSize,
      waitingProducers: this.notFull.getWaitingCount(),
      waitingConsumers: this.notEmpty.getWaitingCount()
    };
  }
}
````
