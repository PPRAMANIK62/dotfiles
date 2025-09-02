# Creational Design Patterns

Creational patterns deal with object creation mechanisms, trying to create objects in a manner suitable to the situation. They help make a system independent of how its objects are created, composed, and represented.

## Table of Contents

1. [Singleton Pattern](#singleton-pattern)
2. [Factory Method Pattern](#factory-method-pattern)
3. [Abstract Factory Pattern](#abstract-factory-pattern)
4. [Builder Pattern](#builder-pattern)
5. [Prototype Pattern](#prototype-pattern)

---

## Singleton Pattern

### Definition and Purpose

The Singleton pattern ensures that a class has only one instance and provides a global point of access to that instance.

### Problem it Solves

- Need exactly one instance of a class (e.g., database connection, logger, configuration manager)
- Global access to that instance
- Lazy initialization to save resources

### Implementation

```typescript
class Singleton {
  private static instance: Singleton | null = null;
  private static isCreating: boolean = false;

  private constructor() {
    // Private constructor prevents direct instantiation
    if (Singleton.isCreating) {
      throw new Error("Use Singleton.getInstance() instead of new Singleton()");
    }
  }

  public static getInstance(): Singleton {
    if (!Singleton.instance) {
      Singleton.isCreating = true;
      Singleton.instance = new Singleton();
      Singleton.isCreating = false;
    }
    return Singleton.instance;
  }

  public someMethod(): string {
    return "Singleton method called";
  }
}

// Alternative: Using a module pattern (more TypeScript-idiomatic)
class DatabaseConnection {
  private static instance: DatabaseConnection;
  private connectionString: string;
  private isConnected: boolean = false;

  private constructor() {
    this.connectionString = "default-connection-string";
  }

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public connect(connectionString?: string): void {
    if (connectionString) {
      this.connectionString = connectionString;
    }
    this.isConnected = true;
    console.log(`Connected to database: ${this.connectionString}`);
  }

  public disconnect(): void {
    this.isConnected = false;
    console.log("Disconnected from database");
  }

  public query(sql: string): any[] {
    if (!this.isConnected) {
      throw new Error("Database not connected");
    }
    console.log(`Executing query: ${sql}`);
    return []; // Mock result
  }
}

// Usage
const singleton1 = Singleton.getInstance();
const singleton2 = Singleton.getInstance();
console.log(singleton1 === singleton2); // true

const db1 = DatabaseConnection.getInstance();
const db2 = DatabaseConnection.getInstance();
console.log(db1 === db2); // true

db1.connect("postgresql://localhost:5432/mydb");
db2.query("SELECT * FROM users"); // Works because db1 and db2 are the same instance
```

### When to Use

- Database connection pools
- Logging services
- Configuration settings
- Cache managers
- Thread pools

### Pros and Cons

**Pros:**

- Controlled access to sole instance
- Reduced memory footprint
- Global access point

**Cons:**

- Difficult to unit test
- Violates Single Responsibility Principle
- Can create tight coupling
- Thread safety concerns

### Real-world Examples

- `java.lang.Runtime`
- Spring Framework's ApplicationContext (by default)
- Database connection pools

### Interview Questions

1. **Q: How do you make Singleton thread-safe?**
   A: Use double-checked locking, synchronized methods, or enum implementation.

2. **Q: What are the problems with Singleton?**
   A: Testing difficulties, tight coupling, violates SRP, global state issues.

3. **Q: How to prevent reflection from breaking Singleton?**
   A: Throw exception in constructor if instance already exists, or use enum.

---

## Factory Method Pattern

### Definition and Purpose

Factory Method creates objects without specifying their exact classes. It defines an interface for creating objects, but lets subclasses decide which class to instantiate.

### Problem it Solves

- Object creation logic is complex
- Need to delegate object creation to subclasses
- Want to localize object creation knowledge

### Implementation

```typescript
// Product interface
interface Vehicle {
  start(): void;
  stop(): void;
  getInfo(): string;
}

// Concrete products
class Car implements Vehicle {
  constructor(private model: string, private year: number) {}

  public start(): void {
    console.log(`${this.model} car started`);
  }

  public stop(): void {
    console.log(`${this.model} car stopped`);
  }

  public getInfo(): string {
    return `Car: ${this.model} (${this.year})`;
  }
}

class Motorcycle implements Vehicle {
  constructor(private model: string, private engineSize: number) {}

  public start(): void {
    console.log(`${this.model} motorcycle started`);
  }

  public stop(): void {
    console.log(`${this.model} motorcycle stopped`);
  }

  public getInfo(): string {
    return `Motorcycle: ${this.model} (${this.engineSize}cc)`;
  }
}

class Truck implements Vehicle {
  constructor(private model: string, private capacity: number) {}

  public start(): void {
    console.log(`${this.model} truck started`);
  }

  public stop(): void {
    console.log(`${this.model} truck stopped`);
  }

  public getInfo(): string {
    return `Truck: ${this.model} (${this.capacity}t capacity)`;
  }
}

// Creator abstract class
abstract class VehicleFactory {
  public abstract createVehicle(): Vehicle;

  // Template method using the factory method
  public deliverVehicle(): Vehicle {
    const vehicle = this.createVehicle();
    console.log(`Delivering: ${vehicle.getInfo()}`);
    vehicle.start();
    return vehicle;
  }
}

// Concrete creators
class CarFactory extends VehicleFactory {
  constructor(
    private model: string = "Generic Car",
    private year: number = 2024
  ) {
    super();
  }

  public createVehicle(): Vehicle {
    return new Car(this.model, this.year);
  }
}

class MotorcycleFactory extends VehicleFactory {
  constructor(
    private model: string = "Generic Bike",
    private engineSize: number = 600
  ) {
    super();
  }

  public createVehicle(): Vehicle {
    return new Motorcycle(this.model, this.engineSize);
  }
}

class TruckFactory extends VehicleFactory {
  constructor(
    private model: string = "Generic Truck",
    private capacity: number = 10
  ) {
    super();
  }

  public createVehicle(): Vehicle {
    return new Truck(this.model, this.capacity);
  }
}

// Alternative: Using function factories (more functional approach)
type VehicleType = "car" | "motorcycle" | "truck";

interface VehicleConfig {
  model: string;
  year?: number;
  engineSize?: number;
  capacity?: number;
}

class VehicleFactoryRegistry {
  private static factories: Map<
    VehicleType,
    (config: VehicleConfig) => Vehicle
  > = new Map([
    ["car", (config) => new Car(config.model, config.year || 2024)],
    [
      "motorcycle",
      (config) => new Motorcycle(config.model, config.engineSize || 600),
    ],
    ["truck", (config) => new Truck(config.model, config.capacity || 10)],
  ]);

  public static createVehicle(
    type: VehicleType,
    config: VehicleConfig
  ): Vehicle {
    const factory = this.factories.get(type);
    if (!factory) {
      throw new Error(`Unknown vehicle type: ${type}`);
    }
    return factory(config);
  }

  public static registerFactory(
    type: VehicleType,
    factory: (config: VehicleConfig) => Vehicle
  ): void {
    this.factories.set(type, factory);
  }
}

// Usage
const carFactory = new CarFactory("Tesla Model 3", 2023);
const car = carFactory.deliverVehicle();

const bikeFactory = new MotorcycleFactory("Harley Davidson", 1200);
const bike = bikeFactory.deliverVehicle();

// Using registry approach
const registryCar = VehicleFactoryRegistry.createVehicle("car", {
  model: "BMW X5",
  year: 2024,
});

const registryTruck = VehicleFactoryRegistry.createVehicle("truck", {
  model: "Volvo FH",
  capacity: 25,
});

console.log(registryCar.getInfo());
console.log(registryTruck.getInfo());
```

### When to Use

- Class can't anticipate the type of objects it needs to create
- Class wants its subclasses to specify the objects it creates
- Need to delegate object creation to helper subclasses

### Pros and Cons

**Pros:**

- Eliminates tight coupling between creator and concrete products
- Single Responsibility Principle
- Open/Closed Principle

**Cons:**

- Code complexity increases
- Need to create many subclasses

### Real-world Examples

- `java.util.Calendar.getInstance()`
- JDBC `DriverManager.getConnection()`
- Spring Framework's BeanFactory

### Interview Questions

1. **Q: Difference between Factory Method and Abstract Factory?**
   A: Factory Method creates one product, Abstract Factory creates families of related products.

2. **Q: When would you use Factory Method over direct instantiation?**
   A: When object creation is complex, when you need flexibility in object creation, or when following dependency inversion.

---

## Abstract Factory Pattern

### Definition and Purpose

Abstract Factory provides an interface for creating families of related or dependent objects without specifying their concrete classes.

### Problem it Solves

- Need to create families of related objects
- Want to ensure objects from the same family are used together
- Need to support multiple product lines

### Implementation

```java
// Abstract products
interface Button {
    void render();
}

interface Checkbox {
    void render();
}

// Windows family
class WindowsButton implements Button {
    public void render() { System.out.println("Windows Button"); }
}

class WindowsCheckbox implements Checkbox {
    public void render() { System.out.println("Windows Checkbox"); }
}

// Mac family
class MacButton implements Button {
    public void render() { System.out.println("Mac Button"); }
}

class MacCheckbox implements Checkbox {
    public void render() { System.out.println("Mac Checkbox"); }
}

// Abstract factory
interface GUIFactory {
    Button createButton();
    Checkbox createCheckbox();
}

// Concrete factories
class WindowsFactory implements GUIFactory {
    public Button createButton() { return new WindowsButton(); }
    public Checkbox createCheckbox() { return new WindowsCheckbox(); }
}

class MacFactory implements GUIFactory {
    public Button createButton() { return new MacButton(); }
    public Checkbox createCheckbox() { return new MacCheckbox(); }
}
```

### When to Use

- System should be independent of how its products are created
- System should work with multiple families of products
- Family of related products should be used together
- Want to provide a library of products revealing only interfaces

### Pros and Cons

**Pros:**

- Ensures product compatibility
- Isolates concrete classes
- Easy to exchange product families
- Promotes consistency among products

**Cons:**

- Difficult to support new kinds of products
- Increases complexity

### Real-world Examples

- Java AWT (Abstract Window Toolkit)
- Database drivers for different databases
- UI frameworks supporting multiple themes

### Interview Questions

1. **Q: How does Abstract Factory differ from Factory Method?**
   A: Abstract Factory creates families of related objects, Factory Method creates single objects.

2. **Q: What happens when you need to add a new product to an Abstract Factory?**
   A: You need to modify the abstract factory interface and all concrete factories.

---

## Builder Pattern

### Definition and Purpose

Builder pattern constructs complex objects step by step. It allows you to produce different types and representations of an object using the same construction code.

### Problem it Solves

- Object construction is complex with many optional parameters
- Want to create different representations of the same object
- Telescoping constructor problem

### Implementation

```java
public class Computer {
    private String CPU;
    private String RAM;
    private String storage;
    private String GPU;
    private boolean hasWiFi;

    private Computer(Builder builder) {
        this.CPU = builder.CPU;
        this.RAM = builder.RAM;
        this.storage = builder.storage;
        this.GPU = builder.GPU;
        this.hasWiFi = builder.hasWiFi;
    }

    public static class Builder {
        private String CPU;
        private String RAM;
        private String storage;
        private String GPU;
        private boolean hasWiFi;

        public Builder setCPU(String CPU) {
            this.CPU = CPU;
            return this;
        }

        public Builder setRAM(String RAM) {
            this.RAM = RAM;
            return this;
        }

        public Builder setStorage(String storage) {
            this.storage = storage;
            return this;
        }

        public Builder setGPU(String GPU) {
            this.GPU = GPU;
            return this;
        }

        public Builder setWiFi(boolean hasWiFi) {
            this.hasWiFi = hasWiFi;
            return this;
        }

        public Computer build() {
            return new Computer(this);
        }
    }
}

// Usage
Computer computer = new Computer.Builder()
    .setCPU("Intel i7")
    .setRAM("16GB")
    .setStorage("512GB SSD")
    .setWiFi(true)
    .build();
```

### When to Use

- Object creation involves many optional parameters
- Want to create immutable objects
- Construction process must allow different representations
- Telescoping constructor becomes unwieldy

### Pros and Cons

**Pros:**

- Clear, readable object construction
- Immutable objects
- Step-by-step construction
- Can reuse builders

**Cons:**

- More verbose than simple constructors
- Requires duplicate code for builder class

### Real-world Examples

- `StringBuilder` in Java
- `HttpClient.Builder` in Java 11
- Lombok's `@Builder` annotation
- SQL query builders

### Interview Questions

1. **Q: When would you use Builder over constructor?**
   A: When you have many optional parameters, want immutable objects, or need step-by-step construction.

2. **Q: How does Builder pattern help with immutability?**
   A: Builder creates the object once with all parameters, preventing modification after creation.

---

## Prototype Pattern

### Definition and Purpose

Prototype pattern creates objects by cloning existing instances rather than creating new instances from scratch.

### Problem it Solves

- Object creation is expensive
- Want to avoid subclasses of object creator
- Need to create objects at runtime
- Object initialization is complex

### Implementation

```java
public abstract class Shape implements Cloneable {
    protected String type;

    public abstract void draw();

    public String getType() {
        return type;
    }

    public Object clone() {
        Object clone = null;
        try {
            clone = super.clone();
        } catch (CloneNotSupportedException e) {
            e.printStackTrace();
        }
        return clone;
    }
}

public class Circle extends Shape {
    public Circle() {
        type = "Circle";
    }

    public void draw() {
        System.out.println("Drawing a Circle");
    }
}

public class Rectangle extends Shape {
    public Rectangle() {
        type = "Rectangle";
    }

    public void draw() {
        System.out.println("Drawing a Rectangle");
    }
}

// Prototype registry
public class ShapeCache {
    private static Map<String, Shape> shapeMap = new HashMap<>();

    public static Shape getShape(String shapeId) {
        Shape cachedShape = shapeMap.get(shapeId);
        return (Shape) cachedShape.clone();
    }

    public static void loadCache() {
        Circle circle = new Circle();
        shapeMap.put("1", circle);

        Rectangle rectangle = new Rectangle();
        shapeMap.put("2", rectangle);
    }
}
```

### When to Use

- Object creation is expensive
- Similar objects differ only in state
- Want to avoid building class hierarchies
- Need to create objects at runtime

### Pros and Cons

**Pros:**

- Performance improvement
- Reduced subclassing
- Dynamic object creation
- Simplified object creation

**Cons:**

- Cloning complex objects can be difficult
- Deep vs shallow copy issues
- Circular references problems

### Real-world Examples

- `Object.clone()` in Java
- JavaScript object creation
- Game development (spawning similar entities)
- Document templates

### Interview Questions

1. **Q: What's the difference between shallow and deep copy?**
   A: Shallow copy copies object references, deep copy creates new objects for all referenced objects.

2. **Q: When would you use Prototype over Factory?**
   A: When object creation is expensive and you have a prototype instance to clone from.

3. **Q: How do you handle circular references in Prototype?**
   A: Use a registry to track cloned objects and reuse them for circular references.

---

## Summary

Creational patterns provide various ways to create objects while hiding creation logic and making the system independent of object creation and composition. Each pattern serves specific scenarios:

- **Singleton**: One instance globally
- **Factory Method**: Delegate creation to subclasses
- **Abstract Factory**: Create families of related objects
- **Builder**: Construct complex objects step-by-step
- **Prototype**: Clone existing objects

Choose the appropriate pattern based on your specific object creation needs and constraints.
