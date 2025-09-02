# Behavioral Design Patterns

Behavioral patterns focus on communication between objects and the assignment of responsibilities. They help define how objects interact and distribute responsibilities among them.

## Table of Contents

1. [Chain of Responsibility Pattern](#chain-of-responsibility-pattern)
2. [Command Pattern](#command-pattern)
3. [Iterator Pattern](#iterator-pattern)
4. [Mediator Pattern](#mediator-pattern)
5. [Memento Pattern](#memento-pattern)
6. [Observer Pattern](#observer-pattern)
7. [State Pattern](#state-pattern)
8. [Strategy Pattern](#strategy-pattern)
9. [Template Method Pattern](#template-method-pattern)
10. [Visitor Pattern](#visitor-pattern)

---

## Chain of Responsibility Pattern

### Definition and Purpose

Chain of Responsibility passes requests along a chain of handlers. Each handler decides either to process the request or pass it to the next handler in the chain.

### Problem it Solves

- Avoid coupling sender of request to its receiver
- Multiple objects may handle a request
- Set of objects that can handle request isn't known a priori

### Implementation

```typescript
// Handler interface
abstract class SupportHandler {
  protected nextHandler: SupportHandler | null = null;

  public setNext(nextHandler: SupportHandler): SupportHandler {
    this.nextHandler = nextHandler;
    return nextHandler; // Allow chaining
  }

  public abstract handleRequest(issue: string, priority: number): void;
}

// Concrete handlers
class Level1Support extends SupportHandler {
  public handleRequest(issue: string, priority: number): void {
    if (priority <= 1) {
      console.log(`Level 1 Support handled: ${issue}`);
    } else if (this.nextHandler) {
      this.nextHandler.handleRequest(issue, priority);
    }
  }
}

class Level2Support extends SupportHandler {
  public handleRequest(issue: string, priority: number): void {
    if (priority <= 2) {
      console.log(`Level 2 Support handled: ${issue}`);
    } else if (this.nextHandler) {
      this.nextHandler.handleRequest(issue, priority);
    }
  }
}

class Level3Support extends SupportHandler {
  public handleRequest(issue: string, priority: number): void {
    if (priority <= 3) {
      console.log(`Level 3 Support handled: ${issue}`);
    } else {
      console.log(`Issue escalated beyond support: ${issue}`);
    }
  }
}

// Usage
const level1 = new Level1Support();
const level2 = new Level2Support();
const level3 = new Level3Support();

level1.setNext(level2).setNext(level3);

level1.handleRequest("Password reset", 1);
level1.handleRequest("Server crash", 3);
```

### When to Use

- Multiple objects can handle a request
- Set of handlers isn't known at compile time
- Want to issue request without specifying receiver explicitly
- Handler set should be specified dynamically

### Pros and Cons

**Pros:**

- Decouples sender and receiver
- Flexible chain composition
- Single Responsibility Principle

**Cons:**

- No guarantee request will be handled
- Performance concerns with long chains
- Debugging can be difficult

### Real-world Examples

- Exception handling in programming languages
- Event handling in GUI frameworks
- Servlet filters in web applications
- Middleware in web frameworks

### Interview Questions

1. **Q: How does Chain of Responsibility promote loose coupling?**
   A: Sender doesn't need to know which specific handler will process the request.

2. **Q: What happens if no handler can process the request?**
   A: Request goes unhandled unless you implement a default handler at the end.

---

## Command Pattern

### Definition and Purpose

Command pattern encapsulates a request as an object, allowing you to parameterize clients with different requests, queue operations, and support undo operations.

### Problem it Solves

- Parameterize objects with operations
- Queue, log, and support undo of operations
- Support macro recording and playback

### Implementation

```typescript
// Command interface
interface Command {
  execute(): void;
  undo(): void;
}

// Receiver
class Light {
  private isOn: boolean = false;

  public turnOn(): void {
    this.isOn = true;
    console.log("Light is ON");
  }

  public turnOff(): void {
    this.isOn = false;
    console.log("Light is OFF");
  }

  public getState(): boolean {
    return this.isOn;
  }
}

// Concrete commands
class LightOnCommand implements Command {
  private light: Light;

  constructor(light: Light) {
    this.light = light;
  }

  public execute(): void {
    this.light.turnOn();
  }

  public undo(): void {
    this.light.turnOff();
  }
}

class LightOffCommand implements Command {
  private light: Light;

  constructor(light: Light) {
    this.light = light;
  }

  public execute(): void {
    this.light.turnOff();
  }

  public undo(): void {
    this.light.turnOn();
  }
}

// Null object pattern
class NoCommand implements Command {
  public execute(): void {}
  public undo(): void {}
}

// Invoker
class RemoteControl {
  private onCommands: Command[];
  private offCommands: Command[];
  private undoCommand: Command;

  constructor() {
    this.onCommands = new Array(7);
    this.offCommands = new Array(7);

    const noCommand = new NoCommand();
    for (let i = 0; i < 7; i++) {
      this.onCommands[i] = noCommand;
      this.offCommands[i] = noCommand;
    }
    this.undoCommand = noCommand;
  }

  public setCommand(
    slot: number,
    onCommand: Command,
    offCommand: Command
  ): void {
    this.onCommands[slot] = onCommand;
    this.offCommands[slot] = offCommand;
  }

  public onButtonPressed(slot: number): void {
    this.onCommands[slot].execute();
    this.undoCommand = this.onCommands[slot];
  }

  public offButtonPressed(slot: number): void {
    this.offCommands[slot].execute();
    this.undoCommand = this.offCommands[slot];
  }

  public undoButtonPressed(): void {
    this.undoCommand.undo();
  }
}

// Usage
const light = new Light();
const lightOn = new LightOnCommand(light);
const lightOff = new LightOffCommand(light);

const remote = new RemoteControl();
remote.setCommand(0, lightOn, lightOff);

remote.onButtonPressed(0); // Light is ON
remote.undoButtonPressed(); // Light is OFF
```

### When to Use

- Parameterize objects with operations
- Queue operations, schedule their execution, or execute them remotely
- Support undo operations
- Support logging and crash recovery

### Pros and Cons

**Pros:**

- Decouples invoker from receiver
- Allows undo/redo operations
- Supports macro commands
- Easy to add new commands

**Cons:**

- Increases number of classes
- Can be overkill for simple operations

### Real-world Examples

- GUI buttons and menu items
- Macro recording in applications
- Database transactions
- Thread pools and job queues

### Interview Questions

1. **Q: How does Command pattern support undo operations?**
   A: Each command stores state needed to reverse its operation in the undo() method.

2. **Q: What's the difference between Command and Strategy patterns?**
   A: Command encapsulates requests as objects; Strategy encapsulates algorithms.

---

## Iterator Pattern

### Definition and Purpose

Iterator pattern provides a way to access elements of a collection sequentially without exposing its underlying representation.

### Problem it Solves

- Access elements of collection without exposing internal structure
- Support multiple traversals of collection
- Provide uniform interface for traversing different collections

### Implementation

```typescript
// Iterator interface
interface Iterator<T> {
  hasNext(): boolean;
  next(): T | null;
}

// Aggregate interface
interface Iterable<T> {
  createIterator(): Iterator<T>;
}

// Concrete collection
class BookCollection implements Iterable<string> {
  private books: string[];
  private count: number = 0;

  constructor(size: number) {
    this.books = new Array(size);
  }

  public addBook(book: string): void {
    if (this.count < this.books.length) {
      this.books[this.count++] = book;
    }
  }

  public createIterator(): Iterator<string> {
    return new BookIterator(this.books, this.count);
  }
}

// Concrete iterator
class BookIterator implements Iterator<string> {
  private books: string[];
  private count: number;
  private position: number = 0;

  constructor(books: string[], count: number) {
    this.books = books;
    this.count = count;
  }

  public hasNext(): boolean {
    return this.position < this.count;
  }

  public next(): string | null {
    if (this.hasNext()) {
      return this.books[this.position++];
    }
    return null;
  }
}

// Usage
const books = new BookCollection(5);
books.addBook("Design Patterns");
books.addBook("Clean Code");
books.addBook("Effective Java");

const iterator = books.createIterator();
while (iterator.hasNext()) {
  console.log(iterator.next());
}

// Alternative: Using TypeScript's built-in iterator protocol
class ModernBookCollection implements Iterable<string> {
  private books: string[] = [];

  public addBook(book: string): void {
    this.books.push(book);
  }

  // Implement Symbol.iterator for for...of loops
  *[Symbol.iterator](): Generator<string, void, unknown> {
    for (const book of this.books) {
      yield book;
    }
  }

  public createIterator(): Iterator<string> {
    return new BookIterator(this.books, this.books.length);
  }
}

// Modern usage with for...of
const modernBooks = new ModernBookCollection();
modernBooks.addBook("TypeScript Handbook");
modernBooks.addBook("JavaScript: The Good Parts");

for (const book of modernBooks) {
  console.log(book);
}
```

### When to Use

- Access collection elements without exposing internal structure
- Support multiple simultaneous traversals
- Provide uniform interface for different collection types

### Pros and Cons

**Pros:**

- Single Responsibility Principle
- Open/Closed Principle
- Can iterate over same collection in parallel
- Can delay iteration and continue when needed

**Cons:**

- Overkill for simple collections
- Less efficient than direct access for some collections

### Real-world Examples

- Java Collections Framework
- Database result sets
- File system traversal
- Tree and graph traversals

### Interview Questions

1. **Q: How does Iterator pattern support multiple traversals?**
   A: Each iterator maintains its own traversal state independently.

2. **Q: What's the benefit of Iterator over direct collection access?**
   A: Encapsulation of traversal logic and uniform interface across different collections.

---

## Mediator Pattern

### Definition and Purpose

Mediator pattern defines how a set of objects interact with each other. It promotes loose coupling by preventing objects from referring to each other explicitly.

### Problem it Solves

- Complex communication between related objects
- Reusable object behavior difficult due to tight coupling
- Behavior distributed among several objects

### Implementation

```typescript
// Mediator interface
interface ChatMediator {
  sendMessage(message: string, user: User): void;
  addUser(user: User): void;
}

// Concrete mediator
class ChatRoom implements ChatMediator {
  private users: User[] = [];

  public addUser(user: User): void {
    this.users.push(user);
  }

  public sendMessage(message: string, sender: User): void {
    this.users.forEach((user) => {
      if (user !== sender) {
        user.receive(message, sender.getName());
      }
    });
  }
}

// Colleague abstract class
abstract class User {
  protected mediator: ChatMediator;
  protected name: string;

  constructor(mediator: ChatMediator, name: string) {
    this.mediator = mediator;
    this.name = name;
  }

  public getName(): string {
    return this.name;
  }

  public abstract send(message: string): void;
  public abstract receive(message: string, senderName: string): void;
}

// Concrete colleagues
class ConcreteUser extends User {
  constructor(mediator: ChatMediator, name: string) {
    super(mediator, name);
  }

  public send(message: string): void {
    console.log(`${this.name} sends: ${message}`);
    this.mediator.sendMessage(message, this);
  }

  public receive(message: string, senderName: string): void {
    console.log(`${this.name} receives from ${senderName}: ${message}`);
  }
}

// Usage
const chatRoom = new ChatRoom();

const user1 = new ConcreteUser(chatRoom, "Alice");
const user2 = new ConcreteUser(chatRoom, "Bob");
const user3 = new ConcreteUser(chatRoom, "Charlie");

chatRoom.addUser(user1);
chatRoom.addUser(user2);
chatRoom.addUser(user3);

user1.send("Hello everyone!");

// Advanced example with typed events
interface ChatEvent {
  type: "message" | "join" | "leave";
  data: any;
  sender: User;
}

class AdvancedChatRoom implements ChatMediator {
  private users: Map<string, User> = new Map();
  private eventHandlers: Map<string, Function[]> = new Map();

  public addUser(user: User): void {
    this.users.set(user.getName(), user);
    this.notifyEvent({
      type: "join",
      data: { userName: user.getName() },
      sender: user,
    });
  }

  public sendMessage(message: string, sender: User): void {
    this.notifyEvent({
      type: "message",
      data: { message },
      sender,
    });
  }

  private notifyEvent(event: ChatEvent): void {
    this.users.forEach((user) => {
      if (user !== event.sender) {
        if (event.type === "message") {
          user.receive(event.data.message, event.sender.getName());
        }
      }
    });
  }
}
```

### When to Use

- Set of objects communicate in complex but well-defined ways
- Reusing object is difficult due to tight coupling
- Behavior distributed among several classes should be customizable

### Pros and Cons

**Pros:**

- Single Responsibility Principle
- Open/Closed Principle
- Reduces coupling between components
- Reusable components

**Cons:**

- Mediator can become a god object
- Increased complexity

### Real-world Examples

- Air traffic control systems
- Chat applications
- GUI dialog boxes
- Workflow engines

### Interview Questions

1. **Q: How does Mediator reduce coupling?**
   A: Objects don't reference each other directly; they communicate through the mediator.

2. **Q: What's the risk of using Mediator pattern?**
   A: The mediator can become overly complex and turn into a god object.

---

## Memento Pattern

### Definition and Purpose

Memento pattern captures and externalizes an object's internal state without violating encapsulation, so the object can be restored to this state later.

### Problem it Solves

- Need to save and restore object state
- Direct access to state would violate encapsulation
- Want to implement undo/redo functionality

### Implementation

```typescript
// Memento
class EditorMemento {
  private readonly content: string;
  private readonly cursorPosition: number;
  private readonly timestamp: Date;

  constructor(content: string, cursorPosition: number) {
    this.content = content;
    this.cursorPosition = cursorPosition;
    this.timestamp = new Date();
  }

  public getContent(): string {
    return this.content;
  }

  public getCursorPosition(): number {
    return this.cursorPosition;
  }

  public getTimestamp(): Date {
    return this.timestamp;
  }
}

// Originator
class TextEditor {
  private content: string = "";
  private cursorPosition: number = 0;

  public write(text: string): void {
    this.content = this.content + text;
    this.cursorPosition = this.content.length;
  }

  public setCursor(position: number): void {
    if (position >= 0 && position <= this.content.length) {
      this.cursorPosition = position;
    }
  }

  public getContent(): string {
    return this.content;
  }

  public getCursorPosition(): number {
    return this.cursorPosition;
  }

  public delete(length: number): void {
    if (this.cursorPosition >= length) {
      this.content =
        this.content.slice(0, this.cursorPosition - length) +
        this.content.slice(this.cursorPosition);
      this.cursorPosition -= length;
    }
  }

  // Create memento
  public save(): EditorMemento {
    return new EditorMemento(this.content, this.cursorPosition);
  }

  // Restore from memento
  public restore(memento: EditorMemento): void {
    this.content = memento.getContent();
    this.cursorPosition = memento.getCursorPosition();
  }
}

// Caretaker
class EditorHistory {
  private history: EditorMemento[] = [];
  private currentIndex: number = -1;
  private maxHistorySize: number = 50;

  public save(editor: TextEditor): void {
    // Remove any redo history when saving new state
    this.history = this.history.slice(0, this.currentIndex + 1);

    const memento = editor.save();
    this.history.push(memento);
    this.currentIndex++;

    // Limit history size
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
      this.currentIndex--;
    }
  }

  public undo(editor: TextEditor): boolean {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      editor.restore(this.history[this.currentIndex]);
      return true;
    }
    return false;
  }

  public redo(editor: TextEditor): boolean {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      editor.restore(this.history[this.currentIndex]);
      return true;
    }
    return false;
  }

  public canUndo(): boolean {
    return this.currentIndex > 0;
  }

  public canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }
}

// Usage
const editor = new TextEditor();
const history = new EditorHistory();

editor.write("Hello ");
history.save(editor);

editor.write("World!");
history.save(editor);

console.log(editor.getContent()); // "Hello World!"

history.undo(editor);
console.log(editor.getContent()); // "Hello "

history.redo(editor);
console.log(editor.getContent()); // "Hello World!"
```

### When to Use

- Need to save snapshots of object state
- Direct access to state would violate encapsulation
- Want to implement undo/redo functionality
- Need to maintain history of state changes

### Pros and Cons

**Pros:**

- Preserves encapsulation boundaries
- Simplifies originator
- Easy to implement undo/redo

**Cons:**

- Memory intensive if mementos are large
- Caretaker must track memento lifecycle
- Dynamic languages might break encapsulation

### Real-world Examples

- Text editors (undo/redo)
- Database transactions
- Game save states
- Browser history

### Interview Questions

1. **Q: How does Memento preserve encapsulation?**
   A: Only the originator can access memento's internal state; caretaker treats it as opaque.

2. **Q: What are the memory implications of Memento pattern?**
   A: Can be memory intensive if state is large or many mementos are stored.

---

## Observer Pattern

### Definition and Purpose

Observer pattern defines a one-to-many dependency between objects so that when one object changes state, all dependents are notified automatically.

### Problem it Solves

- Need to notify multiple objects about state changes
- Want loose coupling between subject and observers
- Number of observers may vary at runtime

### Implementation

```typescript
// Observer interface
interface Observer<T = any> {
  update(data: T): void;
}

// Subject interface
interface Subject<T = any> {
  attach(observer: Observer<T>): void;
  detach(observer: Observer<T>): void;
  notifyObservers(data: T): void;
}

// Concrete subject
class NewsAgency implements Subject<string> {
  private observers: Observer<string>[] = [];
  private news: string = "";

  public attach(observer: Observer<string>): void {
    this.observers.push(observer);
  }

  public detach(observer: Observer<string>): void {
    const index = this.observers.indexOf(observer);
    if (index > -1) {
      this.observers.splice(index, 1);
    }
  }

  public notifyObservers(news: string): void {
    this.observers.forEach((observer) => observer.update(news));
  }

  public setNews(news: string): void {
    this.news = news;
    this.notifyObservers(news);
  }

  public getNews(): string {
    return this.news;
  }
}

// Concrete observers
class NewsChannel implements Observer<string> {
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  public update(news: string): void {
    console.log(`${this.name} received news: ${news}`);
  }
}

// Modern TypeScript approach with EventEmitter-like pattern
type EventMap = {
  news: string;
  breaking: { title: string; severity: "low" | "medium" | "high" };
  weather: { temperature: number; condition: string };
};

class ModernNewsAgency {
  private listeners: Map<keyof EventMap, Function[]> = new Map();

  public on<K extends keyof EventMap>(
    event: K,
    listener: (data: EventMap[K]) => void
  ): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  public off<K extends keyof EventMap>(
    event: K,
    listener: (data: EventMap[K]) => void
  ): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(listener);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  public emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach((listener) => listener(data));
    }
  }
}

// Usage
const agency = new NewsAgency();

const cnn = new NewsChannel("CNN");
const bbc = new NewsChannel("BBC");

agency.attach(cnn);
agency.attach(bbc);

agency.setNews("Breaking: New design pattern discovered!");

// Modern usage
const modernAgency = new ModernNewsAgency();

modernAgency.on("news", (news) => console.log(`Regular news: ${news}`));
modernAgency.on("breaking", (breaking) =>
  console.log(`BREAKING [${breaking.severity}]: ${breaking.title}`)
);

modernAgency.emit("news", "TypeScript 5.0 released");
modernAgency.emit("breaking", {
  title: "Major security vulnerability found",
  severity: "high",
});
```

### When to Use

- Change to one object requires changing many others
- Object should notify others without knowing who they are
- Set of observers should be configurable at runtime

### Pros and Cons

**Pros:**

- Open/Closed Principle
- Establishes relations between objects at runtime
- Loose coupling between subject and observers

**Cons:**

- Observers are notified in random order
- Memory leaks if observers aren't properly detached
- Can cause performance issues with many observers

### Real-world Examples

- Model-View-Controller (MVC) architecture
- Event handling systems
- Stock price monitoring
- Social media notifications

### Interview Questions

1. **Q: How does Observer pattern promote loose coupling?**
   A: Subject only knows observers implement the Observer interface, not their concrete types.

2. **Q: What's the difference between Observer and Mediator?**
   A: Observer is one-to-many communication; Mediator handles many-to-many communication.

---

## State Pattern

### Definition and Purpose

State pattern allows an object to alter its behavior when its internal state changes. The object appears to change its class.

### Problem it Solves

- Object behavior depends on its state
- Operations have large conditional statements depending on state
- State-specific behavior should be defined independently

### Implementation

```typescript
// State interface
interface VendingMachineState {
  insertCoin(machine: VendingMachine): void;
  selectProduct(machine: VendingMachine): void;
  dispense(machine: VendingMachine): void;
  getStateName(): string;
}

// Context
class VendingMachine {
  private noCoinState: VendingMachineState;
  private hasCoinState: VendingMachineState;
  private soldState: VendingMachineState;
  private outOfStockState: VendingMachineState;
  private currentState: VendingMachineState;
  private inventory: number = 10;

  constructor() {
    this.noCoinState = new NoCoinState();
    this.hasCoinState = new HasCoinState();
    this.soldState = new SoldState();
    this.outOfStockState = new OutOfStockState();
    this.currentState =
      this.inventory > 0 ? this.noCoinState : this.outOfStockState;
  }

  public setState(state: VendingMachineState): void {
    this.currentState = state;
    console.log(`State changed to: ${state.getStateName()}`);
  }

  public getNoCoinState(): VendingMachineState {
    return this.noCoinState;
  }
  public getHasCoinState(): VendingMachineState {
    return this.hasCoinState;
  }
  public getSoldState(): VendingMachineState {
    return this.soldState;
  }
  public getOutOfStockState(): VendingMachineState {
    return this.outOfStockState;
  }

  public getInventory(): number {
    return this.inventory;
  }
  public decrementInventory(): void {
    this.inventory--;
    if (this.inventory === 0) {
      this.setState(this.outOfStockState);
    }
  }

  public insertCoin(): void {
    this.currentState.insertCoin(this);
  }

  public selectProduct(): void {
    this.currentState.selectProduct(this);
  }

  public dispense(): void {
    this.currentState.dispense(this);
  }

  public getCurrentState(): string {
    return this.currentState.getStateName();
  }
}

// Concrete states
class NoCoinState implements VendingMachineState {
  public insertCoin(machine: VendingMachine): void {
    console.log("Coin inserted");
    machine.setState(machine.getHasCoinState());
  }

  public selectProduct(machine: VendingMachine): void {
    console.log("Insert coin first");
  }

  public dispense(machine: VendingMachine): void {
    console.log("Insert coin first");
  }

  public getStateName(): string {
    return "NoCoin";
  }
}

class HasCoinState implements VendingMachineState {
  public insertCoin(machine: VendingMachine): void {
    console.log("Coin already inserted");
  }

  public selectProduct(machine: VendingMachine): void {
    console.log("Product selected");
    machine.setState(machine.getSoldState());
  }

  public dispense(machine: VendingMachine): void {
    console.log("Select product first");
  }

  public getStateName(): string {
    return "HasCoin";
  }
}

class SoldState implements VendingMachineState {
  public insertCoin(machine: VendingMachine): void {
    console.log("Please wait, dispensing product");
  }

  public selectProduct(machine: VendingMachine): void {
    console.log("Please wait, dispensing product");
  }

  public dispense(machine: VendingMachine): void {
    console.log("Product dispensed");
    machine.decrementInventory();
    if (machine.getInventory() > 0) {
      machine.setState(machine.getNoCoinState());
    }
  }

  public getStateName(): string {
    return "Sold";
  }
}

class OutOfStockState implements VendingMachineState {
  public insertCoin(machine: VendingMachine): void {
    console.log("Out of stock - coin returned");
  }

  public selectProduct(machine: VendingMachine): void {
    console.log("Out of stock");
  }

  public dispense(machine: VendingMachine): void {
    console.log("Out of stock");
  }

  public getStateName(): string {
    return "OutOfStock";
  }
}

// Usage
const machine = new VendingMachine();

console.log(`Initial state: ${machine.getCurrentState()}`);
machine.insertCoin();
machine.selectProduct();
machine.dispense();
```

### When to Use

- Object behavior depends on its state
- Operations have large conditional statements on object state
- State-specific behavior should be independent

### Pros and Cons

**Pros:**

- Single Responsibility Principle
- Open/Closed Principle
- Eliminates bulky conditionals
- Explicit state transitions

**Cons:**

- Overkill for simple state machines
- Increases number of classes

### Real-world Examples

- TCP connection states
- Game character states
- Order processing workflows
- Media player states

### Interview Questions

1. **Q: How does State pattern eliminate conditional statements?**
   A: Each state handles its own behavior instead of having conditionals in the context.

2. **Q: When would you use State over Strategy?**
   A: When behavior changes based on internal state rather than external algorithm choice.

---

## Strategy Pattern

### Definition and Purpose

Strategy pattern defines a family of algorithms, encapsulates each one, and makes them interchangeable. Strategy lets the algorithm vary independently from clients.

### Problem it Solves

- Multiple ways to perform a task
- Want to switch algorithms at runtime
- Avoid conditional statements for algorithm selection

### Implementation

```typescript
// Strategy interface
interface PaymentStrategy {
  pay(amount: number): Promise<boolean>;
  getPaymentMethod(): string;
}

// Concrete strategies
class CreditCardPayment implements PaymentStrategy {
  private cardNumber: string;
  private expiryDate: string;

  constructor(cardNumber: string, expiryDate: string) {
    this.cardNumber = cardNumber;
    this.expiryDate = expiryDate;
  }

  public async pay(amount: number): Promise<boolean> {
    // Simulate async payment processing
    console.log(`Processing credit card payment of $${amount}`);
    console.log(`Card: ${this.maskCardNumber()}`);

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log(`Payment of $${amount} completed via Credit Card`);
    return true;
  }

  public getPaymentMethod(): string {
    return "Credit Card";
  }

  private maskCardNumber(): string {
    return this.cardNumber.replace(/\d(?=\d{4})/g, "*");
  }
}

class PayPalPayment implements PaymentStrategy {
  private email: string;

  constructor(email: string) {
    this.email = email;
  }

  public async pay(amount: number): Promise<boolean> {
    console.log(`Redirecting to PayPal for payment of $${amount}`);
    console.log(`PayPal account: ${this.email}`);

    // Simulate PayPal redirect and processing
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log(`Payment of $${amount} completed via PayPal`);
    return true;
  }

  public getPaymentMethod(): string {
    return "PayPal";
  }
}

class CryptocurrencyPayment implements PaymentStrategy {
  private walletAddress: string;
  private currency: string;

  constructor(walletAddress: string, currency: string = "BTC") {
    this.walletAddress = walletAddress;
    this.currency = currency;
  }

  public async pay(amount: number): Promise<boolean> {
    console.log(`Initiating ${this.currency} payment of $${amount}`);
    console.log(`Wallet: ${this.walletAddress}`);

    // Simulate blockchain transaction
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(`Payment of $${amount} completed via ${this.currency}`);
    return true;
  }

  public getPaymentMethod(): string {
    return `Cryptocurrency (${this.currency})`;
  }
}

// Context
class ShoppingCart {
  private items: { name: string; price: number }[] = [];
  private paymentStrategy: PaymentStrategy | null = null;

  public addItem(name: string, price: number): void {
    this.items.push({ name, price });
  }

  public setPaymentStrategy(strategy: PaymentStrategy): void {
    this.paymentStrategy = strategy;
    console.log(`Payment method set to: ${strategy.getPaymentMethod()}`);
  }

  public calculateTotal(): number {
    return this.items.reduce((total, item) => total + item.price, 0);
  }

  public async checkout(): Promise<boolean> {
    if (!this.paymentStrategy) {
      console.log("Please select a payment method");
      return false;
    }

    const total = this.calculateTotal();
    console.log(`\nCheckout Summary:`);
    this.items.forEach((item) => console.log(`- ${item.name}: $${item.price}`));
    console.log(`Total: $${total}\n`);

    try {
      const success = await this.paymentStrategy.pay(total);
      if (success) {
        this.items = []; // Clear cart after successful payment
      }
      return success;
    } catch (error) {
      console.log(`Payment failed: ${error}`);
      return false;
    }
  }
}

// Usage
const cart = new ShoppingCart();
cart.addItem("Laptop", 999.99);
cart.addItem("Mouse", 29.99);

// Try different payment strategies
cart.setPaymentStrategy(new CreditCardPayment("1234-5678-9012-3456", "12/25"));
await cart.checkout();

// Add more items and try PayPal
cart.addItem("Keyboard", 79.99);
cart.setPaymentStrategy(new PayPalPayment("user@example.com"));
await cart.checkout();

// Try cryptocurrency
cart.addItem("Monitor", 299.99);
cart.setPaymentStrategy(
  new CryptocurrencyPayment("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "BTC")
);
await cart.checkout();
```

### When to Use

- Multiple ways to perform a task
- Want to switch algorithms at runtime
- Avoid conditional statements for algorithm selection
- Isolate algorithm implementation details

### Pros and Cons

**Pros:**

- Open/Closed Principle
- Runtime algorithm switching
- Isolates algorithm implementation
- Eliminates conditional statements

**Cons:**

- Clients must be aware of different strategies
- Increases number of objects
- Communication overhead between strategy and context

### Real-world Examples

- Sorting algorithms
- Compression algorithms
- Payment processing
- Validation strategies

### Interview Questions

1. **Q: How does Strategy differ from State pattern?**
   A: Strategy chooses algorithm externally; State changes behavior based on internal state.

2. **Q: When would you use Strategy over inheritance?**
   A: When you need runtime algorithm switching and want to avoid class explosion.

---

## Template Method Pattern

### Definition and Purpose

Template Method defines the skeleton of an algorithm in a base class, letting subclasses override specific steps without changing the algorithm's structure.

### Problem it Solves

- Common algorithm structure with varying implementations
- Want to control which parts of algorithm can be overridden
- Avoid code duplication in similar algorithms

### Implementation

```typescript
// Abstract class with template method
abstract class DataProcessor<T = any> {
  // Template method - final implementation
  public async process(): Promise<T[]> {
    console.log("Starting data processing pipeline...");

    const rawData = await this.readData();

    if (this.shouldValidate()) {
      this.validateData(rawData);
    }

    const processedData = await this.processData(rawData);

    if (this.shouldTransform()) {
      const transformedData = this.transformData(processedData);
      await this.writeData(transformedData);
      return transformedData;
    } else {
      await this.writeData(processedData);
      return processedData;
    }
  }

  // Abstract methods to be implemented by subclasses
  protected abstract readData(): Promise<any[]>;
  protected abstract processData(data: any[]): Promise<T[]>;

  // Concrete method with default implementation
  protected async writeData(data: T[]): Promise<void> {
    console.log(`Writing ${data.length} processed records to output`);
    // Default implementation - can be overridden
  }

  // Hook methods (optional override)
  protected shouldValidate(): boolean {
    return true;
  }

  protected shouldTransform(): boolean {
    return false;
  }

  protected validateData(data: any[]): void {
    console.log(`Validating ${data.length} records`);
    if (data.length === 0) {
      throw new Error("No data to process");
    }
  }

  protected transformData(data: T[]): T[] {
    console.log("Applying default transformation");
    return data;
  }
}

// Concrete implementations
interface CSVRecord {
  id: number;
  name: string;
  value: number;
}

class CSVDataProcessor extends DataProcessor<CSVRecord> {
  private filePath: string;

  constructor(filePath: string) {
    super();
    this.filePath = filePath;
  }

  protected async readData(): Promise<string[]> {
    console.log(`Reading data from CSV file: ${this.filePath}`);
    // Simulate reading CSV file
    return ["1,John,100", "2,Jane,200", "3,Bob,150"];
  }

  protected async processData(rawData: string[]): Promise<CSVRecord[]> {
    console.log("Processing CSV data");
    return rawData.map((line) => {
      const [id, name, value] = line.split(",");
      return {
        id: parseInt(id),
        name: name,
        value: parseFloat(value),
      };
    });
  }

  protected shouldTransform(): boolean {
    return true;
  }

  protected transformData(data: CSVRecord[]): CSVRecord[] {
    console.log("Applying CSV-specific transformation (currency conversion)");
    return data.map((record) => ({
      ...record,
      value: record.value * 1.1, // Add 10% markup
    }));
  }
}

interface XMLRecord {
  id: string;
  attributes: Record<string, any>;
}

class XMLDataProcessor extends DataProcessor<XMLRecord> {
  private xmlContent: string;

  constructor(xmlContent: string) {
    super();
    this.xmlContent = xmlContent;
  }

  protected async readData(): Promise<any[]> {
    console.log("Reading data from XML content");
    // Simulate XML parsing
    return [
      { id: "item1", type: "product", price: 99.99 },
      { id: "item2", type: "service", price: 149.99 },
    ];
  }

  protected async processData(rawData: any[]): Promise<XMLRecord[]> {
    console.log("Processing XML data");
    return rawData.map((item) => ({
      id: item.id,
      attributes: {
        type: item.type,
        price: item.price,
        processed: true,
      },
    }));
  }

  // Override hook method
  protected shouldValidate(): boolean {
    return false; // Skip validation for XML
  }

  protected async writeData(data: XMLRecord[]): Promise<void> {
    console.log(`Writing ${data.length} XML records to database`);
    // Custom write implementation for XML
  }
}

class DatabaseDataProcessor extends DataProcessor<any> {
  private connectionString: string;

  constructor(connectionString: string) {
    super();
    this.connectionString = connectionString;
  }

  protected async readData(): Promise<any[]> {
    console.log(`Reading data from database: ${this.connectionString}`);
    // Simulate database query
    return [
      { id: 1, status: "pending", amount: 500 },
      { id: 2, status: "completed", amount: 750 },
    ];
  }

  protected async processData(data: any[]): Promise<any[]> {
    console.log("Processing database records");
    return data.map((record) => ({
      ...record,
      processed_at: new Date().toISOString(),
      status: record.status === "pending" ? "processed" : record.status,
    }));
  }

  protected async writeData(data: any[]): Promise<void> {
    console.log(`Updating ${data.length} records in database`);
    // Custom database update logic
  }
}

// Usage
async function runDataProcessing() {
  const csvProcessor = new CSVDataProcessor("data.csv");
  const csvResults = await csvProcessor.process();
  console.log("CSV Results:", csvResults);

  const xmlProcessor = new XMLDataProcessor("<xml>...</xml>");
  const xmlResults = await xmlProcessor.process();
  console.log("XML Results:", xmlResults);

  const dbProcessor = new DatabaseDataProcessor(
    "postgresql://localhost:5432/mydb"
  );
  const dbResults = await dbProcessor.process();
  console.log("DB Results:", dbResults);
}

// runDataProcessing();
```

### When to Use

- Multiple classes have similar algorithms with minor differences
- Want to control which parts of algorithm can be overridden
- Common behavior should be factored out to avoid duplication

### Pros and Cons

**Pros:**

- Code reuse through inheritance
- Controls which parts can be overridden
- Follows Hollywood Principle ("Don't call us, we'll call you")

**Cons:**

- Limited flexibility compared to composition
- Inheritance-based approach
- Difficult to maintain with complex hierarchies

### Real-world Examples

- Framework lifecycle methods
- Data processing pipelines
- Testing frameworks (setup, test, teardown)
- Servlet lifecycle methods

### Interview Questions

1. **Q: How does Template Method promote code reuse?**
   A: Common algorithm structure is defined once in base class, only varying parts are implemented in subclasses.

2. **Q: What's the difference between Template Method and Strategy?**
   A: Template Method uses inheritance to vary parts of algorithm; Strategy uses composition to vary entire algorithm.

---

## Visitor Pattern

### Definition and Purpose

Visitor pattern represents an operation to be performed on elements of an object structure. It lets you define new operations without changing the classes of elements.

### Problem it Solves

- Need to perform operations on objects of different types
- Want to add new operations without modifying existing classes
- Operations are not related to the objects they operate on

### Implementation

```typescript
// Visitor interface
interface ShapeVisitor<T = void> {
  visitCircle(circle: Circle): T;
  visitRectangle(rectangle: Rectangle): T;
  visitTriangle(triangle: Triangle): T;
}

// Element interface
interface Shape {
  accept<T>(visitor: ShapeVisitor<T>): T;
  getType(): string;
}

// Concrete elements
class Circle implements Shape {
  constructor(private radius: number) {}

  public getRadius(): number {
    return this.radius;
  }

  public getType(): string {
    return "Circle";
  }

  public accept<T>(visitor: ShapeVisitor<T>): T {
    return visitor.visitCircle(this);
  }
}

class Rectangle implements Shape {
  constructor(private width: number, private height: number) {}

  public getWidth(): number {
    return this.width;
  }
  public getHeight(): number {
    return this.height;
  }

  public getType(): string {
    return "Rectangle";
  }

  public accept<T>(visitor: ShapeVisitor<T>): T {
    return visitor.visitRectangle(this);
  }
}

class Triangle implements Shape {
  constructor(private base: number, private height: number) {}

  public getBase(): number {
    return this.base;
  }
  public getHeight(): number {
    return this.height;
  }

  public getType(): string {
    return "Triangle";
  }

  public accept<T>(visitor: ShapeVisitor<T>): T {
    return visitor.visitTriangle(this);
  }
}

// Concrete visitors
class AreaCalculator implements ShapeVisitor<number> {
  public visitCircle(circle: Circle): number {
    const area = Math.PI * circle.getRadius() * circle.getRadius();
    console.log(`Circle area: ${area.toFixed(2)}`);
    return area;
  }

  public visitRectangle(rectangle: Rectangle): number {
    const area = rectangle.getWidth() * rectangle.getHeight();
    console.log(`Rectangle area: ${area}`);
    return area;
  }

  public visitTriangle(triangle: Triangle): number {
    const area = 0.5 * triangle.getBase() * triangle.getHeight();
    console.log(`Triangle area: ${area}`);
    return area;
  }
}

class PerimeterCalculator implements ShapeVisitor<number> {
  public visitCircle(circle: Circle): number {
    const perimeter = 2 * Math.PI * circle.getRadius();
    console.log(`Circle perimeter: ${perimeter.toFixed(2)}`);
    return perimeter;
  }

  public visitRectangle(rectangle: Rectangle): number {
    const perimeter = 2 * (rectangle.getWidth() + rectangle.getHeight());
    console.log(`Rectangle perimeter: ${perimeter}`);
    return perimeter;
  }

  public visitTriangle(triangle: Triangle): number {
    // Simplified - assumes equilateral triangle
    const perimeter = 3 * triangle.getBase();
    console.log(`Triangle perimeter: ${perimeter}`);
    return perimeter;
  }
}

class ShapeRenderer implements ShapeVisitor<string> {
  public visitCircle(circle: Circle): string {
    const svg = `<circle r="${circle.getRadius()}" cx="50" cy="50" fill="blue"/>`;
    console.log(`Rendering circle: ${svg}`);
    return svg;
  }

  public visitRectangle(rectangle: Rectangle): string {
    const svg = `<rect width="${rectangle.getWidth()}" height="${rectangle.getHeight()}" x="10" y="10" fill="red"/>`;
    console.log(`Rendering rectangle: ${svg}`);
    return svg;
  }

  public visitTriangle(triangle: Triangle): string {
    const svg = `<polygon points="0,${triangle.getHeight()} ${
      triangle.getBase() / 2
    },0 ${triangle.getBase()},${triangle.getHeight()}" fill="green"/>`;
    console.log(`Rendering triangle: ${svg}`);
    return svg;
  }
}

// Advanced visitor with state accumulation
class ShapeStatistics implements ShapeVisitor<void> {
  private totalArea: number = 0;
  private totalPerimeter: number = 0;
  private shapeCount: Map<string, number> = new Map();

  public visitCircle(circle: Circle): void {
    const area = Math.PI * circle.getRadius() * circle.getRadius();
    const perimeter = 2 * Math.PI * circle.getRadius();
    this.accumulate("Circle", area, perimeter);
  }

  public visitRectangle(rectangle: Rectangle): void {
    const area = rectangle.getWidth() * rectangle.getHeight();
    const perimeter = 2 * (rectangle.getWidth() + rectangle.getHeight());
    this.accumulate("Rectangle", area, perimeter);
  }

  public visitTriangle(triangle: Triangle): void {
    const area = 0.5 * triangle.getBase() * triangle.getHeight();
    const perimeter = 3 * triangle.getBase(); // Simplified
    this.accumulate("Triangle", area, perimeter);
  }

  private accumulate(shapeType: string, area: number, perimeter: number): void {
    this.totalArea += area;
    this.totalPerimeter += perimeter;
    this.shapeCount.set(shapeType, (this.shapeCount.get(shapeType) || 0) + 1);
  }

  public getStatistics(): {
    totalArea: number;
    totalPerimeter: number;
    shapeCount: Map<string, number>;
    averageArea: number;
  } {
    const totalShapes = Array.from(this.shapeCount.values()).reduce(
      (sum, count) => sum + count,
      0
    );
    return {
      totalArea: this.totalArea,
      totalPerimeter: this.totalPerimeter,
      shapeCount: this.shapeCount,
      averageArea: totalShapes > 0 ? this.totalArea / totalShapes : 0,
    };
  }
}

// Usage
const shapes: Shape[] = [
  new Circle(5),
  new Rectangle(4, 6),
  new Triangle(3, 4),
  new Circle(3),
  new Rectangle(2, 8),
];

// Calculate areas
const areaCalculator = new AreaCalculator();
const areas = shapes.map((shape) => shape.accept(areaCalculator));
console.log("Areas:", areas);

// Calculate perimeters
const perimeterCalculator = new PerimeterCalculator();
const perimeters = shapes.map((shape) => shape.accept(perimeterCalculator));
console.log("Perimeters:", perimeters);

// Render shapes
const renderer = new ShapeRenderer();
const svgElements = shapes.map((shape) => shape.accept(renderer));
console.log("SVG Elements:", svgElements);

// Collect statistics
const statistics = new ShapeStatistics();
shapes.forEach((shape) => shape.accept(statistics));
console.log("Statistics:", statistics.getStatistics());

// Modern TypeScript approach with discriminated unions
type ModernShape =
  | { type: "circle"; radius: number }
  | { type: "rectangle"; width: number; height: number }
  | { type: "triangle"; base: number; height: number };

class ModernShapeProcessor {
  public calculateArea(shape: ModernShape): number {
    switch (shape.type) {
      case "circle":
        return Math.PI * shape.radius * shape.radius;
      case "rectangle":
        return shape.width * shape.height;
      case "triangle":
        return 0.5 * shape.base * shape.height;
    }
  }

  public calculatePerimeter(shape: ModernShape): number {
    switch (shape.type) {
      case "circle":
        return 2 * Math.PI * shape.radius;
      case "rectangle":
        return 2 * (shape.width + shape.height);
      case "triangle":
        return 3 * shape.base; // Simplified
    }
  }
}

// Modern usage
const modernShapes: ModernShape[] = [
  { type: "circle", radius: 5 },
  { type: "rectangle", width: 4, height: 6 },
  { type: "triangle", base: 3, height: 4 },
];

const modernProcessor = new ModernShapeProcessor();
modernShapes.forEach((shape) => {
  console.log(`${shape.type} area: ${modernProcessor.calculateArea(shape)}`);
  console.log(
    `${shape.type} perimeter: ${modernProcessor.calculatePerimeter(shape)}`
  );
});
```

### When to Use

- Object structure contains many classes with differing interfaces
- Need to perform many distinct operations on objects
- Want to add new operations without changing existing classes
- Operations are not related to the objects they operate on

### Pros and Cons

**Pros:**

- Open/Closed Principle
- Single Responsibility Principle
- Can accumulate state while visiting elements
- Can work with objects of different types

**Cons:**

- Adding new element types is difficult
- Might break encapsulation
- Can be overkill for simple operations

### Real-world Examples

- Compiler design (AST traversal)
- Document processing (XML/HTML parsing)
- File system operations
- Reporting systems

### Interview Questions

1. **Q: When would you use Visitor over adding methods to classes?**
   A: When you can't modify existing classes or when operations are not core to the objects.

2. **Q: What's the main drawback of Visitor pattern?**
   A: Adding new element types requires modifying all visitor interfaces and implementations.

---

## Summary

Behavioral patterns define how objects interact and distribute responsibilities:

- **Chain of Responsibility**: Pass requests along handler chain
- **Command**: Encapsulate requests as objects
- **Iterator**: Access collection elements sequentially
- **Mediator**: Define object interaction through mediator
- **Memento**: Capture and restore object state
- **Observer**: Notify multiple objects of state changes
- **State**: Change behavior based on internal state
- **Strategy**: Encapsulate interchangeable algorithms
- **Template Method**: Define algorithm skeleton in base class
- **Visitor**: Define operations on object structure elements

Choose based on your specific interaction and responsibility distribution needs.
