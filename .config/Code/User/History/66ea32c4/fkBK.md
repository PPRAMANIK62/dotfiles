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

---

## Thread Synchronization Mechanisms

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
