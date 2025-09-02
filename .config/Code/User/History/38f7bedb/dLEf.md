# Microservices Architecture

This guide covers essential microservices concepts for system design interviews.

## Table of Contents

1. [Choreography vs. Orchestration](#choreography-vs-orchestration)
2. [API Gateway](#api-gateway)
3. [Circuit Breaker Pattern](#circuit-breaker-pattern)
4. [Saga Pattern](#saga-pattern)
5. [Caching Strategies](#caching-strategies)
6. [Load Balancing](#load-balancing)
7. [Interview Questions](#interview-questions)

---

## Choreography vs. Orchestration

### Choreography

**Definition**: Services communicate directly with each other without a central coordinator.

**Characteristics**:

- Decentralized control
- Event-driven communication
- Services know about their immediate dependencies
- Loose coupling between services

**Implementation Example**:

```typescript
interface Event {
  id: string;
  type: string;
  data: any;
  timestamp: Date;
  source: string;
}

interface EventBus {
  publish(event: Event): Promise<void>;
  subscribe(eventType: string, handler: (event: Event) => Promise<void>): void;
}

class SimpleEventBus implements EventBus {
  private subscribers: Map<string, Array<(event: Event) => Promise<void>>> =
    new Map();

  async publish(event: Event): Promise<void> {
    const handlers = this.subscribers.get(event.type) || [];
    const promises = handlers.map((handler) =>
      handler(event).catch((error) =>
        console.error(`Handler failed for event ${event.type}:`, error)
      )
    );
    await Promise.allSettled(promises);
  }

  subscribe(eventType: string, handler: (event: Event) => Promise<void>): void {
    if (!this.subscribers.has(eventType)) {
      this.subscribers.set(eventType, []);
    }
    this.subscribers.get(eventType)!.push(handler);
  }
}

// Order Service
class OrderService {
  constructor(private eventBus: EventBus) {
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.eventBus.subscribe(
      "PaymentProcessed",
      this.handlePaymentProcessed.bind(this)
    );
    this.eventBus.subscribe(
      "InventoryReserved",
      this.handleInventoryReserved.bind(this)
    );
  }

  async createOrder(orderData: any): Promise<string> {
    const orderId = `order_${Date.now()}`;

    // Create order
    console.log(`Creating order ${orderId}`);

    // Publish event for other services to react
    await this.eventBus.publish({
      id: `event_${Date.now()}`,
      type: "OrderCreated",
      data: { orderId, ...orderData },
      timestamp: new Date(),
      source: "OrderService",
    });

    return orderId;
  }

  private async handlePaymentProcessed(event: Event): Promise<void> {
    console.log(
      `Order service: Payment processed for order ${event.data.orderId}`
    );
    // Update order status
  }

  private async handleInventoryReserved(event: Event): Promise<void> {
    console.log(
      `Order service: Inventory reserved for order ${event.data.orderId}`
    );
    // Update order status
  }
}

// Payment Service
class PaymentService {
  constructor(private eventBus: EventBus) {
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.eventBus.subscribe("OrderCreated", this.handleOrderCreated.bind(this));
  }

  private async handleOrderCreated(event: Event): Promise<void> {
    const { orderId, amount } = event.data;
    console.log(`Processing payment for order ${orderId}, amount: ${amount}`);

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Publish payment result
    await this.eventBus.publish({
      id: `event_${Date.now()}`,
      type: "PaymentProcessed",
      data: { orderId, amount, status: "success" },
      timestamp: new Date(),
      source: "PaymentService",
    });
  }
}

// Inventory Service
class InventoryService {
  constructor(private eventBus: EventBus) {
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.eventBus.subscribe("OrderCreated", this.handleOrderCreated.bind(this));
  }

  private async handleOrderCreated(event: Event): Promise<void> {
    const { orderId, items } = event.data;
    console.log(`Reserving inventory for order ${orderId}`);

    // Simulate inventory reservation
    await new Promise((resolve) => setTimeout(resolve, 800));

    // Publish inventory result
    await this.eventBus.publish({
      id: `event_${Date.now()}`,
      type: "InventoryReserved",
      data: { orderId, items },
      timestamp: new Date(),
      source: "InventoryService",
    });
  }
}
```

### Orchestration

**Definition**: A central coordinator (orchestrator) manages the workflow and communication between services.

**Implementation Example**:

```typescript
interface ServiceCall {
  service: string;
  method: string;
  data: any;
}

interface WorkflowStep {
  id: string;
  serviceCalls: ServiceCall[];
  onSuccess?: string; // Next step ID
  onFailure?: string; // Failure step ID
  compensationCalls?: ServiceCall[]; // For rollback
}

class WorkflowOrchestrator {
  private workflows: Map<string, WorkflowStep[]> = new Map();
  private services: Map<string, any> = new Map();

  registerService(name: string, service: any): void {
    this.services.set(name, service);
  }

  defineWorkflow(workflowId: string, steps: WorkflowStep[]): void {
    this.workflows.set(workflowId, steps);
  }

  async executeWorkflow(workflowId: string, initialData: any): Promise<any> {
    const steps = this.workflows.get(workflowId);
    if (!steps) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const executionContext = {
      data: initialData,
      completedSteps: [] as string[],
      currentStep: 0,
    };

    try {
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        console.log(`Executing step: ${step.id}`);

        const stepResult = await this.executeStep(step, executionContext.data);
        executionContext.data = { ...executionContext.data, ...stepResult };
        executionContext.completedSteps.push(step.id);
        executionContext.currentStep = i + 1;
      }

      return executionContext.data;
    } catch (error) {
      console.error("Workflow execution failed:", error);
      await this.compensate(executionContext);
      throw error;
    }
  }

  private async executeStep(step: WorkflowStep, data: any): Promise<any> {
    const results: any = {};

    for (const serviceCall of step.serviceCalls) {
      const service = this.services.get(serviceCall.service);
      if (!service) {
        throw new Error(`Service ${serviceCall.service} not found`);
      }

      const method = service[serviceCall.method];
      if (!method) {
        throw new Error(
          `Method ${serviceCall.method} not found on service ${serviceCall.service}`
        );
      }

      const result = await method.call(service, {
        ...data,
        ...serviceCall.data,
      });
      results[serviceCall.service] = result;
    }

    return results;
  }

  private async compensate(executionContext: any): Promise<void> {
    console.log("Starting compensation...");

    // Execute compensation in reverse order
    for (let i = executionContext.completedSteps.length - 1; i >= 0; i--) {
      const stepId = executionContext.completedSteps[i];
      // Find step and execute compensation calls
      // Implementation details omitted for brevity
    }
  }
}

// Usage example
const eventBus = new SimpleEventBus();
const orderService = new OrderService(eventBus);
const paymentService = new PaymentService(eventBus);
const inventoryService = new InventoryService(eventBus);

// Choreography example
orderService.createOrder({
  items: ["item1", "item2"],
  amount: 100,
  customerId: "customer123",
});
```

**Choreography vs. Orchestration Comparison**:

| Aspect           | Choreography  | Orchestration           |
| ---------------- | ------------- | ----------------------- |
| Control          | Decentralized | Centralized             |
| Coupling         | Loose         | Tighter                 |
| Complexity       | Distributed   | Centralized             |
| Debugging        | Harder        | Easier                  |
| Scalability      | Better        | Limited by orchestrator |
| Failure Handling | Complex       | Easier                  |

---

## API Gateway

**Definition**: A single entry point for all client requests that routes requests to appropriate microservices.

**Key Features**:

- Request routing
- Authentication and authorization
- Rate limiting
- Request/response transformation
- Monitoring and analytics

**Implementation Example**:

```typescript
interface Route {
  path: string;
  method: string;
  service: string;
  endpoint: string;
  middleware?: string[];
}

interface Middleware {
  name: string;
  execute(request: any, response: any, next: () => void): Promise<void>;
}

class APIGateway {
  private routes: Route[] = [];
  private middleware: Map<string, Middleware> = new Map();
  private services: Map<string, string> = new Map(); // service name -> base URL

  addRoute(route: Route): void {
    this.routes.push(route);
  }

  addMiddleware(middleware: Middleware): void {
    this.middleware.set(middleware.name, middleware);
  }

  registerService(name: string, baseUrl: string): void {
    this.services.set(name, baseUrl);
  }

  async handleRequest(request: any): Promise<any> {
    const route = this.findRoute(request.path, request.method);
    if (!route) {
      return { status: 404, body: { error: "Route not found" } };
    }

    try {
      // Execute middleware chain
      await this.executeMiddleware(route.middleware || [], request);

      // Forward request to service
      const serviceUrl = this.services.get(route.service);
      if (!serviceUrl) {
        return { status: 500, body: { error: "Service not available" } };
      }

      const targetUrl = `${serviceUrl}${route.endpoint}`;
      const response = await this.forwardRequest(targetUrl, request);

      return response;
    } catch (error) {
      console.error("Request handling failed:", error);
      return { status: 500, body: { error: "Internal server error" } };
    }
  }

  private findRoute(path: string, method: string): Route | null {
    return (
      this.routes.find(
        (route) => this.matchPath(route.path, path) && route.method === method
      ) || null
    );
  }

  private matchPath(routePath: string, requestPath: string): boolean {
    // Simple path matching (in production, use more sophisticated matching)
    const routeSegments = routePath.split("/");
    const requestSegments = requestPath.split("/");

    if (routeSegments.length !== requestSegments.length) {
      return false;
    }

    for (let i = 0; i < routeSegments.length; i++) {
      const routeSegment = routeSegments[i];
      const requestSegment = requestSegments[i];

      if (routeSegment.startsWith(":")) {
        // Parameter segment, matches any value
        continue;
      }

      if (routeSegment !== requestSegment) {
        return false;
      }
    }

    return true;
  }

  private async executeMiddleware(
    middlewareNames: string[],
    request: any
  ): Promise<void> {
    for (const name of middlewareNames) {
      const middleware = this.middleware.get(name);
      if (middleware) {
        await new Promise<void>((resolve, reject) => {
          middleware.execute(request, {}, () => resolve()).catch(reject);
        });
      }
    }
  }

  private async forwardRequest(url: string, request: any): Promise<any> {
    // Simulate HTTP request to service
    console.log(`Forwarding ${request.method} request to ${url}`);

    // In real implementation, use HTTP client like axios
    await new Promise((resolve) => setTimeout(resolve, 100));

    return {
      status: 200,
      body: { message: "Success", data: request.body },
    };
  }
}

// Middleware implementations
class AuthenticationMiddleware implements Middleware {
  name = "authentication";

  async execute(request: any, response: any, next: () => void): Promise<void> {
    const token = request.headers?.authorization;

    if (!token) {
      throw new Error("Authentication required");
    }

    // Validate token (simplified)
    if (!token.startsWith("Bearer ")) {
      throw new Error("Invalid token format");
    }

    console.log("Authentication successful");
    next();
  }
}

class RateLimitingMiddleware implements Middleware {
  name = "rateLimit";
  private requests: Map<string, number[]> = new Map();
  private limit = 100; // requests per minute
  private window = 60000; // 1 minute in milliseconds

  async execute(request: any, response: any, next: () => void): Promise<void> {
    const clientId =
      request.headers?.["x-client-id"] || request.ip || "anonymous";
    const now = Date.now();

    if (!this.requests.has(clientId)) {
      this.requests.set(clientId, []);
    }

    const clientRequests = this.requests.get(clientId)!;

    // Remove old requests outside the window
    const validRequests = clientRequests.filter(
      (timestamp) => now - timestamp < this.window
    );

    if (validRequests.length >= this.limit) {
      throw new Error("Rate limit exceeded");
    }

    validRequests.push(now);
    this.requests.set(clientId, validRequests);

    console.log(`Rate limit check passed for ${clientId}`);
    next();
  }
}

// Usage example
const gateway = new APIGateway();

// Register services
gateway.registerService("userService", "http://user-service:3001");
gateway.registerService("orderService", "http://order-service:3002");

// Add middleware
gateway.addMiddleware(new AuthenticationMiddleware());
gateway.addMiddleware(new RateLimitingMiddleware());

// Define routes
gateway.addRoute({
  path: "/api/users/:id",
  method: "GET",
  service: "userService",
  endpoint: "/users/:id",
  middleware: ["authentication", "rateLimit"],
});

gateway.addRoute({
  path: "/api/orders",
  method: "POST",
  service: "orderService",
  endpoint: "/orders",
  middleware: ["authentication", "rateLimit"],
});

// Handle request
gateway
  .handleRequest({
    path: "/api/users/123",
    method: "GET",
    headers: { authorization: "Bearer valid-token" },
    body: {},
  })
  .then((response) => {
    console.log("Response:", response);
  });
```

---

## Circuit Breaker Pattern

**Definition**: Prevents cascading failures by monitoring service calls and "opening" the circuit when failures exceed a threshold.

**States**:

1. **Closed**: Normal operation, requests pass through
2. **Open**: Circuit is open, requests fail immediately
3. **Half-Open**: Testing if service has recovered

**Implementation Example**:

```typescript
enum CircuitState {
  CLOSED = "closed",
  OPEN = "open",
  HALF_OPEN = "half_open",
}

interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringPeriod: number;
  halfOpenMaxCalls: number;
}

class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private halfOpenCalls: number = 0;

  constructor(
    private config: CircuitBreakerConfig,
    private serviceName: string
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.state = CircuitState.HALF_OPEN;
        this.halfOpenCalls = 0;
        console.log(
          `Circuit breaker for ${this.serviceName}: Moving to HALF_OPEN`
        );
      } else {
        throw new Error(`Circuit breaker is OPEN for ${this.serviceName}`);
      }
    }

    if (this.state === CircuitState.HALF_OPEN) {
      if (this.halfOpenCalls >= this.config.halfOpenMaxCalls) {
        throw new Error(
          `Circuit breaker HALF_OPEN limit exceeded for ${this.serviceName}`
        );
      }
      this.halfOpenCalls++;
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    if (this.state === CircuitState.HALF_OPEN) {
      console.log(
        `Circuit breaker for ${this.serviceName}: Success in HALF_OPEN, moving to CLOSED`
      );
      this.state = CircuitState.CLOSED;
    }
    this.failureCount = 0;
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === CircuitState.HALF_OPEN) {
      console.log(
        `Circuit breaker for ${this.serviceName}: Failure in HALF_OPEN, moving to OPEN`
      );
      this.state = CircuitState.OPEN;
    } else if (this.failureCount >= this.config.failureThreshold) {
      console.log(
        `Circuit breaker for ${this.serviceName}: Failure threshold reached, moving to OPEN`
      );
      this.state = CircuitState.OPEN;
    }
  }

  private shouldAttemptReset(): boolean {
    return Date.now() - this.lastFailureTime >= this.config.recoveryTimeout;
  }

  getState(): { state: CircuitState; failureCount: number } {
    return {
      state: this.state,
      failureCount: this.failureCount,
    };
  }
}

// Service with circuit breaker
class PaymentServiceClient {
  private circuitBreaker: CircuitBreaker;

  constructor() {
    this.circuitBreaker = new CircuitBreaker(
      {
        failureThreshold: 3,
        recoveryTimeout: 5000, // 5 seconds
        monitoringPeriod: 1000,
        halfOpenMaxCalls: 2,
      },
      "PaymentService"
    );
  }

  async processPayment(amount: number): Promise<string> {
    return this.circuitBreaker.execute(async () => {
      // Simulate service call
      console.log(`Processing payment of $${amount}`);

      // Simulate random failures
      if (Math.random() < 0.7) {
        // 70% failure rate for demo
        throw new Error("Payment service unavailable");
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
      return `payment_${Date.now()}`;
    });
  }
}

// Usage example
const paymentClient = new PaymentServiceClient();

async function simulatePayments() {
  for (let i = 0; i < 10; i++) {
    try {
      const result = await paymentClient.processPayment(100);
      console.log(`Payment successful: ${result}`);
    } catch (error) {
      console.error(`Payment failed: ${error.message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

// simulatePayments();
```

---

## Saga Pattern

**Definition**: A pattern for managing distributed transactions across multiple microservices using a sequence of local transactions.

**Types**:

1. **Choreography-based Saga**: Services communicate through events
2. **Orchestration-based Saga**: Central coordinator manages the saga

**Implementation Example**:

```typescript
interface SagaStep {
  id: string;
  service: string;
  action: string;
  compensationAction: string;
  data: any;
}

interface SagaExecution {
  sagaId: string;
  steps: SagaStep[];
  currentStep: number;
  status: "running" | "completed" | "failed" | "compensating";
  completedSteps: string[];
}

class SagaOrchestrator {
  private executions: Map<string, SagaExecution> = new Map();
  private services: Map<string, any> = new Map();

  registerService(name: string, service: any): void {
    this.services.set(name, service);
  }

  async executeSaga(sagaId: string, steps: SagaStep[]): Promise<boolean> {
    const execution: SagaExecution = {
      sagaId,
      steps,
      currentStep: 0,
      status: "running",
      completedSteps: [],
    };

    this.executions.set(sagaId, execution);

    try {
      // Execute all steps
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        console.log(`Executing saga step: ${step.id}`);

        await this.executeStep(step);
        execution.completedSteps.push(step.id);
        execution.currentStep = i + 1;
      }

      execution.status = "completed";
      console.log(`Saga ${sagaId} completed successfully`);
      return true;
    } catch (error) {
      console.error(`Saga ${sagaId} failed:`, error);
      execution.status = "compensating";
      await this.compensate(execution);
      execution.status = "failed";
      return false;
    }
  }

  private async executeStep(step: SagaStep): Promise<any> {
    const service = this.services.get(step.service);
    if (!service) {
      throw new Error(`Service ${step.service} not found`);
    }

    const action = service[step.action];
    if (!action) {
      throw new Error(
        `Action ${step.action} not found on service ${step.service}`
      );
    }

    return await action.call(service, step.data);
  }

  private async compensate(execution: SagaExecution): Promise<void> {
    console.log(`Starting compensation for saga ${execution.sagaId}`);

    // Execute compensation actions in reverse order
    for (let i = execution.completedSteps.length - 1; i >= 0; i--) {
      const stepId = execution.completedSteps[i];
      const step = execution.steps.find((s) => s.id === stepId);

      if (step) {
        try {
          console.log(`Compensating step: ${step.id}`);
          const service = this.services.get(step.service);
          const compensationAction = service[step.compensationAction];

          if (compensationAction) {
            await compensationAction.call(service, step.data);
          }
        } catch (error) {
          console.error(`Compensation failed for step ${step.id}:`, error);
          // In production, you might want to retry or alert
        }
      }
    }
  }

  getSagaStatus(sagaId: string): SagaExecution | null {
    return this.executions.get(sagaId) || null;
  }
}

// Example services for saga
class OrderService {
  private orders: Map<string, any> = new Map();

  async createOrder(data: any): Promise<string> {
    const orderId = `order_${Date.now()}`;
    this.orders.set(orderId, { ...data, status: "created" });
    console.log(`Order created: ${orderId}`);
    return orderId;
  }

  async cancelOrder(data: any): Promise<void> {
    const orderId = data.orderId || data.result;
    if (this.orders.has(orderId)) {
      this.orders.delete(orderId);
      console.log(`Order cancelled: ${orderId}`);
    }
  }
}

class PaymentService {
  private payments: Map<string, any> = new Map();

  async processPayment(data: any): Promise<string> {
    // Simulate payment failure for demo
    if (Math.random() < 0.3) {
      throw new Error("Payment processing failed");
    }

    const paymentId = `payment_${Date.now()}`;
    this.payments.set(paymentId, data);
    console.log(`Payment processed: ${paymentId}`);
    return paymentId;
  }

  async refundPayment(data: any): Promise<void> {
    const paymentId = data.paymentId || data.result;
    if (this.payments.has(paymentId)) {
      this.payments.delete(paymentId);
      console.log(`Payment refunded: ${paymentId}`);
    }
  }
}

class InventoryService {
  private reservations: Map<string, any> = new Map();

  async reserveItems(data: any): Promise<string> {
    const reservationId = `reservation_${Date.now()}`;
    this.reservations.set(reservationId, data);
    console.log(`Items reserved: ${reservationId}`);
    return reservationId;
  }

  async releaseReservation(data: any): Promise<void> {
    const reservationId = data.reservationId || data.result;
    if (this.reservations.has(reservationId)) {
      this.reservations.delete(reservationId);
      console.log(`Reservation released: ${reservationId}`);
    }
  }
}

// Usage example
const sagaOrchestrator = new SagaOrchestrator();
const orderService = new OrderService();
const paymentService = new PaymentService();
const inventoryService = new InventoryService();

sagaOrchestrator.registerService("orderService", orderService);
sagaOrchestrator.registerService("paymentService", paymentService);
sagaOrchestrator.registerService("inventoryService", inventoryService);

// Define order processing saga
const orderSagaSteps: SagaStep[] = [
  {
    id: "create-order",
    service: "orderService",
    action: "createOrder",
    compensationAction: "cancelOrder",
    data: { customerId: "customer123", items: ["item1", "item2"] },
  },
  {
    id: "reserve-inventory",
    service: "inventoryService",
    action: "reserveItems",
    compensationAction: "releaseReservation",
    data: { items: ["item1", "item2"] },
  },
  {
    id: "process-payment",
    service: "paymentService",
    action: "processPayment",
    compensationAction: "refundPayment",
    data: { amount: 100, customerId: "customer123" },
  },
];

// Execute saga
sagaOrchestrator.executeSaga("order-saga-1", orderSagaSteps).then((success) => {
  console.log(`Saga execution result: ${success ? "Success" : "Failed"}`);
});
```

---

## Caching Strategies

### Cache Aside (Lazy Loading)

**Definition**: Application manages the cache directly. Read from cache first, if miss then read from database and update cache.

```typescript
interface CacheStore {
  get(key: string): Promise<any>;
  set(key: string, value: any, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

class CacheAsidePattern {
  constructor(
    private cache: CacheStore,
    private database: any,
    private defaultTTL: number = 3600 // 1 hour
  ) {}

  async get(key: string): Promise<any> {
    // Try cache first
    let value = await this.cache.get(key);

    if (value !== null) {
      console.log(`Cache hit for key: ${key}`);
      return value;
    }

    console.log(`Cache miss for key: ${key}`);

    // Cache miss, fetch from database
    value = await this.database.get(key);

    if (value !== null) {
      // Update cache
      await this.cache.set(key, value, this.defaultTTL);
    }

    return value;
  }

  async set(key: string, value: any): Promise<void> {
    // Update database
    await this.database.set(key, value);

    // Update cache
    await this.cache.set(key, value, this.defaultTTL);
  }

  async delete(key: string): Promise<void> {
    // Delete from database
    await this.database.delete(key);

    // Remove from cache
    await this.cache.delete(key);
  }
}
```

### Write-Through Caching

**Definition**: Write to cache and database simultaneously. Ensures cache is always consistent with database.

```typescript
class WriteThroughCache {
  constructor(
    private cache: CacheStore,
    private database: any,
    private defaultTTL: number = 3600
  ) {}

  async get(key: string): Promise<any> {
    // Always read from cache (should be consistent with DB)
    const value = await this.cache.get(key);

    if (value !== null) {
      return value;
    }

    // If not in cache, read from database and cache it
    const dbValue = await this.database.get(key);
    if (dbValue !== null) {
      await this.cache.set(key, dbValue, this.defaultTTL);
    }

    return dbValue;
  }

  async set(key: string, value: any): Promise<void> {
    // Write to both cache and database simultaneously
    await Promise.all([
      this.cache.set(key, value, this.defaultTTL),
      this.database.set(key, value),
    ]);
  }

  async delete(key: string): Promise<void> {
    // Delete from both cache and database
    await Promise.all([this.cache.delete(key), this.database.delete(key)]);
  }
}
```

### Write-Behind Caching

**Definition**: Write to cache immediately, write to database asynchronously later.

```typescript
class WriteBehindCache {
  private writeQueue: Map<string, { value: any; timestamp: number }> =
    new Map();
  private flushInterval: NodeJS.Timeout;

  constructor(
    private cache: CacheStore,
    private database: any,
    private defaultTTL: number = 3600,
    private flushIntervalMs: number = 5000 // 5 seconds
  ) {
    this.startFlushTimer();
  }

  async get(key: string): Promise<any> {
    // Check write queue first (most recent data)
    const queuedWrite = this.writeQueue.get(key);
    if (queuedWrite) {
      return queuedWrite.value;
    }

    // Then check cache
    const cachedValue = await this.cache.get(key);
    if (cachedValue !== null) {
      return cachedValue;
    }

    // Finally check database
    const dbValue = await this.database.get(key);
    if (dbValue !== null) {
      await this.cache.set(key, dbValue, this.defaultTTL);
    }

    return dbValue;
  }

  async set(key: string, value: any): Promise<void> {
    // Write to cache immediately
    await this.cache.set(key, value, this.defaultTTL);

    // Queue for database write
    this.writeQueue.set(key, { value, timestamp: Date.now() });
  }

  private startFlushTimer(): void {
    this.flushInterval = setInterval(async () => {
      await this.flushWrites();
    }, this.flushIntervalMs);
  }

  private async flushWrites(): Promise<void> {
    if (this.writeQueue.size === 0) return;

    console.log(`Flushing ${this.writeQueue.size} writes to database`);

    const writes = Array.from(this.writeQueue.entries());
    this.writeQueue.clear();

    // Write to database in batch
    const writePromises = writes.map(([key, data]) =>
      this.database.set(key, data.value).catch((error) => {
        console.error(`Failed to write ${key} to database:`, error);
        // Re-queue failed writes
        this.writeQueue.set(key, data);
      })
    );

    await Promise.allSettled(writePromises);
  }

  async shutdown(): Promise<void> {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
    }
    await this.flushWrites();
  }
}
```

---

## Interview Questions

### Common Questions

1. **Q: When would you choose choreography over orchestration?**
   A: Choreography for loose coupling and scalability; orchestration for complex workflows and easier debugging.

2. **Q: What are the benefits of using an API Gateway?**
   A: Single entry point, cross-cutting concerns, protocol translation, monitoring, and security.

3. **Q: How does circuit breaker prevent cascading failures?**
   A: By failing fast when service is down, preventing resource exhaustion and allowing time for recovery.

4. **Q: What are the challenges of implementing saga pattern?**
   A: Compensation logic complexity, eventual consistency, and debugging distributed transactions.

5. **Q: How do you handle service discovery in microservices?**
   A: Use service registry (Consul, etcd), DNS-based discovery, or service mesh (Istio).

### Advanced Questions

1. **Q: How do you implement distributed tracing across microservices?**
2. **Q: What are the trade-offs between different caching strategies?**
3. **Q: How do you handle data consistency in microservices architecture?**
4. **Q: What are the challenges of testing microservices?**
5. **Q: How do you implement security in a microservices architecture?**
