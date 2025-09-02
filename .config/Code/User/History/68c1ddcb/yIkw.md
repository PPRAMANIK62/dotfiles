# Object-Oriented Design Principles

This guide covers essential OOP principles and SOLID principles that are fundamental for system design interviews.

## Table of Contents

1. [Core OOP Principles](#core-oop-principles)
2. [SOLID Principles](#solid-principles)
3. [Interview Questions](#interview-questions)

## Core OOP Principles

### DRY (Don't Repeat Yourself)

**Definition**: Every piece of knowledge must have a single, unambiguous, authoritative representation within a system.

**Problem it Solves**:

- Code duplication leads to maintenance nightmares
- Changes need to be made in multiple places
- Inconsistencies arise when one copy is updated but others aren't

**Implementation Example**:

```typescript
// ❌ Violates DRY
class UserService {
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

class NewsletterService {
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

// ✅ Follows DRY
class ValidationUtils {
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

class UserService {
  validateEmail(email: string): boolean {
    return ValidationUtils.validateEmail(email);
  }
}

class NewsletterService {
  validateEmail(email: string): boolean {
    return ValidationUtils.validateEmail(email);
  }
}
```

**Interview Tips**:

- Mention extraction of common functionality into utilities/services
- Discuss configuration management and constants
- Talk about template methods and inheritance

---

### KISS (Keep It Simple, Stupid)

**Definition**: Systems work best when they are kept simple rather than made complicated.

**Problem it Solves**:

- Complex solutions are harder to understand and maintain
- Over-engineering leads to unnecessary complexity
- Simple solutions are more reliable and easier to debug

**Implementation Example**:

```typescript
// ❌ Violates KISS - Over-engineered
interface PaymentStrategy {
  process(amount: number): Promise<PaymentResult>;
}

class PaymentProcessor {
  private strategies: Map<string, PaymentStrategy> = new Map();
  private middleware: PaymentMiddleware[] = [];
  private eventBus: EventBus;

  async processPayment(type: string, amount: number): Promise<PaymentResult> {
    // Complex middleware chain, event handling, etc.
  }
}

// ✅ Follows KISS - Simple and direct
class PaymentService {
  async processPayment(
    type: "credit" | "debit" | "paypal",
    amount: number
  ): Promise<boolean> {
    switch (type) {
      case "credit":
        return this.processCreditCard(amount);
      case "debit":
        return this.processDebitCard(amount);
      case "paypal":
        return this.processPayPal(amount);
      default:
        throw new Error(`Unsupported payment type: ${type}`);
    }
  }

  private async processCreditCard(amount: number): Promise<boolean> {
    // Simple credit card processing
    return true;
  }
}
```

**Interview Tips**:

- Start with the simplest solution that works
- Add complexity only when necessary
- Prefer composition over complex inheritance hierarchies

---

### YAGNI (You Aren't Gonna Need It)

**Definition**: Don't implement functionality until you actually need it.

**Problem it Solves**:

- Prevents over-engineering and premature optimization
- Reduces code complexity and maintenance burden
- Saves development time and resources

**Implementation Example**:

```typescript
// ❌ Violates YAGNI - Building features not currently needed
class UserManager {
  private users: Map<string, User> = new Map();
  private userGroups: Map<string, UserGroup> = new Map(); // Not needed yet
  private permissions: Map<string, Permission[]> = new Map(); // Not needed yet
  private auditLog: AuditEntry[] = []; // Not needed yet

  createUser(userData: UserData): User {
    // Complex implementation with features not currently required
  }

  // Methods for features that aren't needed yet
  assignUserToGroup(userId: string, groupId: string): void {}
  setUserPermissions(userId: string, permissions: Permission[]): void {}
  auditUserAction(userId: string, action: string): void {}
}

// ✅ Follows YAGNI - Only implement what's needed now
class UserManager {
  private users: Map<string, User> = new Map();

  createUser(userData: UserData): User {
    const user = new User(userData);
    this.users.set(user.id, user);
    return user;
  }

  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  updateUser(id: string, updates: Partial<UserData>): boolean {
    const user = this.users.get(id);
    if (user) {
      Object.assign(user, updates);
      return true;
    }
    return false;
  }
}
```

**Interview Tips**:

- Focus on current requirements, not hypothetical future needs
- Mention iterative development and refactoring
- Discuss the cost of maintaining unused code

---

### Law of Demeter (Principle of Least Knowledge)

**Definition**: A unit should only talk to its immediate friends; don't talk to strangers.

**Problem it Solves**:

- Reduces coupling between classes
- Makes code more maintainable and flexible
- Prevents chain of method calls that break encapsulation

**Implementation Example**:

```typescript
// ❌ Violates Law of Demeter
class Order {
  constructor(private customer: Customer) {}

  getCustomerCity(): string {
    // Violates LoD - accessing nested objects
    return this.customer.getAddress().getCity();
  }
}

class Customer {
  constructor(private address: Address) {}

  getAddress(): Address {
    return this.address;
  }
}

// ✅ Follows Law of Demeter
class Order {
  constructor(private customer: Customer) {}

  getCustomerCity(): string {
    // Delegate to customer, don't access nested objects directly
    return this.customer.getCity();
  }
}

class Customer {
  constructor(private address: Address) {}

  getCity(): string {
    // Customer handles its own data access
    return this.address.getCity();
  }
}
```

**Interview Tips**:

- Mention the "one dot rule" (though not absolute)
- Discuss how it improves testability
- Talk about facade patterns and delegation

---

### Open/Closed Principle

**Definition**: Software entities should be open for extension but closed for modification.

**Problem it Solves**:

- Allows adding new functionality without changing existing code
- Reduces risk of introducing bugs in working code
- Promotes code reusability and maintainability

**Implementation Example**:

```typescript
// ❌ Violates Open/Closed Principle
class DiscountCalculator {
  calculateDiscount(customerType: string, amount: number): number {
    switch (customerType) {
      case "regular":
        return amount * 0.05;
      case "premium":
        return amount * 0.1;
      case "vip":
        return amount * 0.15;
      default:
        return 0;
    }
    // Adding new customer types requires modifying this class
  }
}

// ✅ Follows Open/Closed Principle
interface DiscountStrategy {
  calculateDiscount(amount: number): number;
}

class RegularCustomerDiscount implements DiscountStrategy {
  calculateDiscount(amount: number): number {
    return amount * 0.05;
  }
}

class PremiumCustomerDiscount implements DiscountStrategy {
  calculateDiscount(amount: number): number {
    return amount * 0.1;
  }
}

class VIPCustomerDiscount implements DiscountStrategy {
  calculateDiscount(amount: number): number {
    return amount * 0.15;
  }
}

class DiscountCalculator {
  calculateDiscount(strategy: DiscountStrategy, amount: number): number {
    return strategy.calculateDiscount(amount);
  }
}

// New customer types can be added without modifying existing code
class CorporateCustomerDiscount implements DiscountStrategy {
  calculateDiscount(amount: number): number {
    return amount * 0.2;
  }
}
```

**Interview Tips**:

- Mention Strategy pattern, Template Method pattern
- Discuss plugin architectures
- Talk about dependency injection and inversion of control

---

## SOLID Principles

The SOLID principles are five design principles that make software designs more understandable, flexible, and maintainable.

### Single Responsibility Principle (SRP)

**Definition**: A class should have only one reason to change.

**Problem it Solves**:

- Classes with multiple responsibilities are harder to understand and maintain
- Changes to one responsibility can affect others
- Violates separation of concerns

**Implementation Example**:

```typescript
// ❌ Violates SRP - Multiple responsibilities
class User {
  constructor(public name: string, public email: string) {}

  // Responsibility 1: User data management
  updateEmail(newEmail: string): void {
    this.email = newEmail;
  }

  // Responsibility 2: Email validation
  validateEmail(): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(this.email);
  }

  // Responsibility 3: Database operations
  save(): void {
    // Database save logic
    console.log(`Saving user ${this.name} to database`);
  }

  // Responsibility 4: Email sending
  sendWelcomeEmail(): void {
    // Email sending logic
    console.log(`Sending welcome email to ${this.email}`);
  }
}

// ✅ Follows SRP - Single responsibility per class
class User {
  constructor(public name: string, public email: string) {}

  updateEmail(newEmail: string): void {
    this.email = newEmail;
  }
}

class EmailValidator {
  static validate(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

class UserRepository {
  save(user: User): void {
    console.log(`Saving user ${user.name} to database`);
  }
}

class EmailService {
  sendWelcomeEmail(user: User): void {
    console.log(`Sending welcome email to ${user.email}`);
  }
}
```

**Interview Tips**:

- Each class should have one job and do it well
- Changes should affect only one class
- Mention cohesion and coupling

---

### Liskov Substitution Principle (LSP)

**Definition**: Objects of a superclass should be replaceable with objects of its subclasses without breaking the application.

**Problem it Solves**:

- Ensures that inheritance is used correctly
- Prevents unexpected behavior when using polymorphism
- Maintains the contract defined by the base class

**Implementation Example**:

```typescript
// ❌ Violates LSP
class Bird {
  fly(): void {
    console.log("Flying...");
  }
}

class Penguin extends Bird {
  fly(): void {
    throw new Error("Penguins can't fly!"); // Violates LSP
  }
}

// Client code breaks when using Penguin
function makeBirdFly(bird: Bird): void {
  bird.fly(); // Will throw error for Penguin
}

// ✅ Follows LSP
abstract class Bird {
  abstract move(): void;
}

class FlyingBird extends Bird {
  move(): void {
    this.fly();
  }

  private fly(): void {
    console.log("Flying...");
  }
}

class SwimmingBird extends Bird {
  move(): void {
    this.swim();
  }

  private swim(): void {
    console.log("Swimming...");
  }
}

class Eagle extends FlyingBird {}
class Penguin extends SwimmingBird {}

// Client code works with any Bird
function makeBirdMove(bird: Bird): void {
  bird.move(); // Works for all Bird subclasses
}
```

---

### Interface Segregation Principle (ISP)

**Definition**: No client should be forced to depend on methods it does not use.

**Problem it Solves**:

- Prevents fat interfaces that force unnecessary dependencies
- Reduces coupling between classes
- Makes interfaces more focused and cohesive

**Implementation Example**:

```typescript
// ❌ Violates ISP - Fat interface
interface Worker {
  work(): void;
  eat(): void;
  sleep(): void;
  code(): void;
  design(): void;
}

class Developer implements Worker {
  work(): void {
    console.log("Working...");
  }
  eat(): void {
    console.log("Eating...");
  }
  sleep(): void {
    console.log("Sleeping...");
  }
  code(): void {
    console.log("Coding...");
  }
  design(): void {
    throw new Error("Developers don't design!");
  } // Forced to implement
}

// ✅ Follows ISP - Segregated interfaces
interface Workable {
  work(): void;
}

interface Eatable {
  eat(): void;
}

interface Sleepable {
  sleep(): void;
}

interface Codeable {
  code(): void;
}

interface Designable {
  design(): void;
}

class Developer implements Workable, Eatable, Sleepable, Codeable {
  work(): void {
    console.log("Working...");
  }
  eat(): void {
    console.log("Eating...");
  }
  sleep(): void {
    console.log("Sleeping...");
  }
  code(): void {
    console.log("Coding...");
  }
}

class Designer implements Workable, Eatable, Sleepable, Designable {
  work(): void {
    console.log("Working...");
  }
  eat(): void {
    console.log("Eating...");
  }
  sleep(): void {
    console.log("Sleeping...");
  }
  design(): void {
    console.log("Designing...");
  }
}
```

---

### Dependency Inversion Principle (DIP)

**Definition**: High-level modules should not depend on low-level modules. Both should depend on abstractions.

**Problem it Solves**:

- Reduces coupling between high-level and low-level modules
- Makes code more flexible and testable
- Enables dependency injection and inversion of control

**Implementation Example**:

```typescript
// ❌ Violates DIP - High-level depends on low-level
class MySQLDatabase {
  save(data: string): void {
    console.log(`Saving to MySQL: ${data}`);
  }
}

class UserService {
  private database = new MySQLDatabase(); // Direct dependency

  createUser(userData: string): void {
    // Business logic
    this.database.save(userData);
  }
}

// ✅ Follows DIP - Both depend on abstraction
interface Database {
  save(data: string): void;
}

class MySQLDatabase implements Database {
  save(data: string): void {
    console.log(`Saving to MySQL: ${data}`);
  }
}

class PostgreSQLDatabase implements Database {
  save(data: string): void {
    console.log(`Saving to PostgreSQL: ${data}`);
  }
}

class UserService {
  constructor(private database: Database) {} // Dependency injection

  createUser(userData: string): void {
    // Business logic
    this.database.save(userData);
  }
}

// Usage
const mysqlDb = new MySQLDatabase();
const postgresDb = new PostgreSQLDatabase();

const userService1 = new UserService(mysqlDb);
const userService2 = new UserService(postgresDb);
```

---

## Interview Questions

### Common Questions

1. **Q: How do SOLID principles improve code quality?**
   A: They reduce coupling, increase cohesion, improve testability, and make code more maintainable and extensible.

2. **Q: Give an example of when you might violate DRY principle intentionally.**
   A: When the duplication is coincidental rather than knowledge duplication, or when the cost of abstraction exceeds the benefit.

3. **Q: How does the Law of Demeter relate to microservices architecture?**
   A: Services should only communicate with their immediate dependencies, not chain through multiple services.

4. **Q: What's the difference between Open/Closed Principle and YAGNI?**
   A: OCP is about designing for extension without modification; YAGNI is about not implementing features until needed.

5. **Q: How do you balance KISS with extensibility requirements?**
   A: Start simple, use well-defined interfaces, and add complexity incrementally when requirements become clear.

### Advanced Questions

1. **Q: How do these principles apply to distributed systems?**
2. **Q: What are the trade-offs of following these principles strictly?**
3. **Q: How do you refactor legacy code to follow these principles?**
4. **Q: Which principle is most important in microservices architecture?**
5. **Q: How do these principles relate to design patterns?**
