# Structural Design Patterns

Structural patterns deal with object composition and relationships between entities. They help ensure that if one part of a system changes, the entire structure doesn't need to change.

## Table of Contents

1. [Adapter Pattern](#adapter-pattern)
2. [Bridge Pattern](#bridge-pattern)
3. [Composite Pattern](#composite-pattern)
4. [Decorator Pattern](#decorator-pattern)
5. [Facade Pattern](#facade-pattern)
6. [Flyweight Pattern](#flyweight-pattern)
7. [Proxy Pattern](#proxy-pattern)

---

## Adapter Pattern

### Definition and Purpose

The Adapter pattern allows incompatible interfaces to work together. It acts as a bridge between two incompatible interfaces.

### Problem it Solves

- Need to use an existing class with an incompatible interface
- Want to create a reusable class that cooperates with unrelated classes
- Legacy code integration with new systems

### Implementation

```typescript
// Target interface (what client expects)
interface MediaPlayer {
  play(audioType: string, fileName: string): Promise<void>;
  getSupportedFormats(): string[];
}

// Adaptee (existing incompatible interface)
interface AdvancedMediaPlayer {
  playVlc(fileName: string): Promise<void>;
  playMp4(fileName: string): Promise<void>;
  getPlayerInfo(): string;
}

class VlcPlayer implements AdvancedMediaPlayer {
  public async playVlc(fileName: string): Promise<void> {
    console.log(`Playing VLC file: ${fileName}`);
    // Simulate async playback
    await new Promise((resolve) => setTimeout(resolve, 1000));
    console.log(`VLC playback completed: ${fileName}`);
  }

  public async playMp4(fileName: string): Promise<void> {
    throw new Error("VLC player doesn't support MP4 format");
  }

  public getPlayerInfo(): string {
    return "VLC Media Player v3.0";
  }
}

class Mp4Player implements AdvancedMediaPlayer {
  public async playVlc(fileName: string): Promise<void> {
    throw new Error("MP4 player doesn't support VLC format");
  }

  public async playMp4(fileName: string): Promise<void> {
    console.log(`Playing MP4 file: ${fileName}`);
    // Simulate async playback
    await new Promise((resolve) => setTimeout(resolve, 800));
    console.log(`MP4 playback completed: ${fileName}`);
  }

  public getPlayerInfo(): string {
    return "MP4 Player v2.1";
  }
}

// Additional legacy player
class FlvPlayer {
  public playFlv(fileName: string): void {
    console.log(`Playing FLV file: ${fileName}`);
  }

  public getVersion(): string {
    return "FLV Player v1.5";
  }
}

// Adapter
class MediaAdapter implements MediaPlayer {
  private advancedPlayer: AdvancedMediaPlayer | null = null;
  private flvPlayer: FlvPlayer | null = null;

  constructor(private audioType: string) {
    this.setupPlayer(audioType.toLowerCase());
  }

  private setupPlayer(audioType: string): void {
    switch (audioType) {
      case "vlc":
        this.advancedPlayer = new VlcPlayer();
        break;
      case "mp4":
        this.advancedPlayer = new Mp4Player();
        break;
      case "flv":
        this.flvPlayer = new FlvPlayer();
        break;
      default:
        throw new Error(`Unsupported audio type: ${audioType}`);
    }
  }

  public async play(audioType: string, fileName: string): Promise<void> {
    const type = audioType.toLowerCase();

    try {
      if (type === "vlc" && this.advancedPlayer) {
        await this.advancedPlayer.playVlc(fileName);
      } else if (type === "mp4" && this.advancedPlayer) {
        await this.advancedPlayer.playMp4(fileName);
      } else if (type === "flv" && this.flvPlayer) {
        this.flvPlayer.playFlv(fileName);
      } else {
        throw new Error(`Cannot play ${audioType} format`);
      }
    } catch (error) {
      console.error(`Playback error: ${error}`);
      throw error;
    }
  }

  public getSupportedFormats(): string[] {
    if (this.advancedPlayer instanceof VlcPlayer) {
      return ["vlc"];
    } else if (this.advancedPlayer instanceof Mp4Player) {
      return ["mp4"];
    } else if (this.flvPlayer) {
      return ["flv"];
    }
    return [];
  }
}

// Client
class AudioPlayer implements MediaPlayer {
  private adapters: Map<string, MediaAdapter> = new Map();

  public async play(audioType: string, fileName: string): Promise<void> {
    const type = audioType.toLowerCase();

    if (type === "mp3") {
      console.log(`Playing MP3 file: ${fileName}`);
      // Native MP3 support
      await new Promise((resolve) => setTimeout(resolve, 500));
      console.log(`MP3 playback completed: ${fileName}`);
    } else {
      try {
        let adapter = this.adapters.get(type);
        if (!adapter) {
          adapter = new MediaAdapter(type);
          this.adapters.set(type, adapter);
        }
        await adapter.play(type, fileName);
      } catch (error) {
        console.error(`Failed to play ${fileName}: ${error}`);
        throw error;
      }
    }
  }

  public getSupportedFormats(): string[] {
    const formats = ["mp3"];
    this.adapters.forEach((adapter, type) => {
      formats.push(...adapter.getSupportedFormats());
    });
    return [...new Set(formats)]; // Remove duplicates
  }
}

// Modern TypeScript approach with function adapters
type PlayFunction = (fileName: string) => Promise<void> | void;

class ModernMediaAdapter {
  private playerMap: Map<string, PlayFunction> = new Map();

  constructor() {
    this.setupPlayers();
  }

  private setupPlayers(): void {
    // Adapt different player interfaces to a common function signature
    const vlcPlayer = new VlcPlayer();
    const mp4Player = new Mp4Player();
    const flvPlayer = new FlvPlayer();

    this.playerMap.set("vlc", (fileName: string) =>
      vlcPlayer.playVlc(fileName)
    );
    this.playerMap.set("mp4", (fileName: string) =>
      mp4Player.playMp4(fileName)
    );
    this.playerMap.set("flv", (fileName: string) =>
      flvPlayer.playFlv(fileName)
    );
    this.playerMap.set("mp3", (fileName: string) => {
      console.log(`Playing MP3: ${fileName}`);
    });
  }

  public async play(format: string, fileName: string): Promise<void> {
    const player = this.playerMap.get(format.toLowerCase());
    if (!player) {
      throw new Error(`Unsupported format: ${format}`);
    }

    const result = player(fileName);
    if (result instanceof Promise) {
      await result;
    }
  }

  public getSupportedFormats(): string[] {
    return Array.from(this.playerMap.keys());
  }
}

// Usage
async function demonstrateAdapter() {
  const player = new AudioPlayer();

  try {
    await player.play("mp3", "song.mp3");
    await player.play("vlc", "movie.vlc");
    await player.play("mp4", "video.mp4");
    await player.play("flv", "animation.flv");

    console.log("Supported formats:", player.getSupportedFormats());
  } catch (error) {
    console.error("Playback failed:", error);
  }

  // Modern approach
  const modernAdapter = new ModernMediaAdapter();
  console.log(
    "\nModern adapter supported formats:",
    modernAdapter.getSupportedFormats()
  );

  await modernAdapter.play("mp3", "modern_song.mp3");
  await modernAdapter.play("vlc", "modern_movie.vlc");
}

// demonstrateAdapter();
```

### When to Use

- Legacy system integration
- Third-party library integration
- Interface incompatibility issues
- Wrapper for existing functionality

### Pros and Cons

**Pros:**

- Allows incompatible classes to work together
- Promotes code reuse
- Separates interface conversion from business logic

**Cons:**

- Increases code complexity
- Additional layer of abstraction

### Real-world Examples

- `java.util.Arrays.asList()`
- `java.io.InputStreamReader`
- Database drivers (JDBC adapters)
- Spring Framework's adapters

### Interview Questions

1. **Q: Difference between Adapter and Facade?**
   A: Adapter makes incompatible interfaces compatible; Facade provides simplified interface to complex subsystem.

2. **Q: When would you use Adapter pattern?**
   A: When integrating legacy code, third-party libraries, or when interfaces are incompatible.

---

## Bridge Pattern

### Definition and Purpose

Bridge pattern separates an abstraction from its implementation, allowing both to vary independently.

### Problem it Solves

- Want to avoid permanent binding between abstraction and implementation
- Need to share implementation among multiple objects
- Want to extend abstractions and implementations independently

### Implementation

```typescript
// Implementation interface
interface DrawingAPI {
  drawCircle(x: number, y: number, radius: number): void;
  drawRectangle(x: number, y: number, width: number, height: number): void;
  drawLine(x1: number, y1: number, x2: number, y2: number): void;
  setColor(color: string): void;
  getAPIName(): string;
}

// Concrete implementations
class CanvasDrawingAPI implements DrawingAPI {
  private color: string = "black";
  private canvas: HTMLCanvasElement | null = null;

  constructor(canvasId?: string) {
    if (typeof document !== "undefined" && canvasId) {
      this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    }
  }

  public drawCircle(x: number, y: number, radius: number): void {
    console.log(
      `Canvas API: Drawing circle at (${x}, ${y}) with radius ${radius} in ${this.color}`
    );
    // In a real implementation, you would draw on the actual canvas
    if (this.canvas) {
      const ctx = this.canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }

  public drawRectangle(
    x: number,
    y: number,
    width: number,
    height: number
  ): void {
    console.log(
      `Canvas API: Drawing rectangle at (${x}, ${y}) with size ${width}x${height} in ${this.color}`
    );
    if (this.canvas) {
      const ctx = this.canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(x, y, width, height);
      }
    }
  }

  public drawLine(x1: number, y1: number, x2: number, y2: number): void {
    console.log(
      `Canvas API: Drawing line from (${x1}, ${y1}) to (${x2}, ${y2}) in ${this.color}`
    );
    if (this.canvas) {
      const ctx = this.canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
  }

  public setColor(color: string): void {
    this.color = color;
  }

  public getAPIName(): string {
    return "Canvas Drawing API";
  }
}

class SVGDrawingAPI implements DrawingAPI {
  private color: string = "black";
  private svgElements: string[] = [];

  public drawCircle(x: number, y: number, radius: number): void {
    console.log(
      `SVG API: Drawing circle at (${x}, ${y}) with radius ${radius} in ${this.color}`
    );
    const svgCircle = `<circle cx="${x}" cy="${y}" r="${radius}" fill="${this.color}" />`;
    this.svgElements.push(svgCircle);
  }

  public drawRectangle(
    x: number,
    y: number,
    width: number,
    height: number
  ): void {
    console.log(
      `SVG API: Drawing rectangle at (${x}, ${y}) with size ${width}x${height} in ${this.color}`
    );
    const svgRect = `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${this.color}" />`;
    this.svgElements.push(svgRect);
  }

  public drawLine(x1: number, y1: number, x2: number, y2: number): void {
    console.log(
      `SVG API: Drawing line from (${x1}, ${y1}) to (${x2}, ${y2}) in ${this.color}`
    );
    const svgLine = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${this.color}" />`;
    this.svgElements.push(svgLine);
  }

  public setColor(color: string): void {
    this.color = color;
  }

  public getAPIName(): string {
    return "SVG Drawing API";
  }

  public getSVG(): string {
    return `<svg xmlns="http://www.w3.org/2000/svg">\n${this.svgElements.join(
      "\n"
    )}\n</svg>`;
  }
}

class ConsoleDrawingAPI implements DrawingAPI {
  private color: string = "black";

  public drawCircle(x: number, y: number, radius: number): void {
    console.log(
      `Console API: ○ Circle at (${x}, ${y}) radius=${radius} color=${this.color}`
    );
  }

  public drawRectangle(
    x: number,
    y: number,
    width: number,
    height: number
  ): void {
    console.log(
      `Console API: □ Rectangle at (${x}, ${y}) size=${width}x${height} color=${this.color}`
    );
  }

  public drawLine(x: number, y: number, x2: number, y2: number): void {
    console.log(
      `Console API: ─ Line from (${x}, ${y}) to (${x2}, ${y2}) color=${this.color}`
    );
  }

  public setColor(color: string): void {
    this.color = color;
  }

  public getAPIName(): string {
    return "Console Drawing API";
  }
}

// Abstraction
abstract class Shape {
  protected drawingAPI: DrawingAPI;
  protected color: string = "black";

  constructor(drawingAPI: DrawingAPI) {
    this.drawingAPI = drawingAPI;
  }

  public abstract draw(): void;
  public abstract resize(factor: number): void;
  public abstract move(deltaX: number, deltaY: number): void;

  public setColor(color: string): void {
    this.color = color;
    this.drawingAPI.setColor(color);
  }

  public getDrawingAPI(): string {
    return this.drawingAPI.getAPIName();
  }
}

// Refined abstractions
class CircleShape extends Shape {
  private x: number;
  private y: number;
  private radius: number;

  constructor(x: number, y: number, radius: number, drawingAPI: DrawingAPI) {
    super(drawingAPI);
    this.x = x;
    this.y = y;
    this.radius = radius;
  }

  public draw(): void {
    this.drawingAPI.drawCircle(this.x, this.y, this.radius);
  }

  public resize(factor: number): void {
    this.radius *= factor;
    console.log(
      `Circle resized by factor ${factor}, new radius: ${this.radius}`
    );
  }

  public move(deltaX: number, deltaY: number): void {
    this.x += deltaX;
    this.y += deltaY;
    console.log(`Circle moved to (${this.x}, ${this.y})`);
  }

  public getArea(): number {
    return Math.PI * this.radius * this.radius;
  }
}

class RectangleShape extends Shape {
  private x: number;
  private y: number;
  private width: number;
  private height: number;

  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    drawingAPI: DrawingAPI
  ) {
    super(drawingAPI);
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  public draw(): void {
    this.drawingAPI.drawRectangle(this.x, this.y, this.width, this.height);
  }

  public resize(factor: number): void {
    this.width *= factor;
    this.height *= factor;
    console.log(
      `Rectangle resized by factor ${factor}, new size: ${this.width}x${this.height}`
    );
  }

  public move(deltaX: number, deltaY: number): void {
    this.x += deltaX;
    this.y += deltaY;
    console.log(`Rectangle moved to (${this.x}, ${this.y})`);
  }

  public getArea(): number {
    return this.width * this.height;
  }
}

// Usage
function demonstrateBridge() {
  // Create different drawing implementations
  const canvasAPI = new CanvasDrawingAPI("myCanvas");
  const svgAPI = new SVGDrawingAPI();
  const consoleAPI = new ConsoleDrawingAPI();

  // Create shapes with different drawing implementations
  const canvasCircle = new CircleShape(50, 50, 25, canvasAPI);
  const svgCircle = new CircleShape(100, 100, 30, svgAPI);
  const consoleRectangle = new RectangleShape(10, 10, 40, 20, consoleAPI);

  // Set colors and draw
  canvasCircle.setColor("red");
  canvasCircle.draw();
  canvasCircle.resize(1.5);
  canvasCircle.draw();

  svgCircle.setColor("blue");
  svgCircle.draw();
  svgCircle.move(20, 20);
  svgCircle.draw();

  consoleRectangle.setColor("green");
  consoleRectangle.draw();
  consoleRectangle.resize(2);
  consoleRectangle.draw();

  // Show API information
  console.log(`Canvas circle uses: ${canvasCircle.getDrawingAPI()}`);
  console.log(`SVG circle uses: ${svgCircle.getDrawingAPI()}`);
  console.log(`Console rectangle uses: ${consoleRectangle.getDrawingAPI()}`);

  // Get SVG output
  if (svgAPI instanceof SVGDrawingAPI) {
    console.log("Generated SVG:", svgAPI.getSVG());
  }
}

// demonstrateBridge();
```

### When to Use

- Want to avoid compile-time binding between abstraction and implementation
- Need to share implementation among multiple objects
- Changes in implementation shouldn't impact clients
- Platform-specific implementations

### Pros and Cons

**Pros:**

- Decouples interface and implementation
- Improved extensibility
- Implementation details hidden from clients
- Platform independence

**Cons:**

- Increases complexity
- Additional indirection

### Real-world Examples

- JDBC drivers
- Device drivers
- GUI frameworks (AWT/Swing)
- Database abstraction layers

### Interview Questions

1. **Q: How does Bridge differ from Adapter?**
   A: Bridge separates abstraction from implementation; Adapter makes incompatible interfaces work together.

2. **Q: When would you choose Bridge over inheritance?**
   A: When you want to avoid explosion of classes and need runtime binding between abstraction and implementation.

---

## Composite Pattern

### Definition and Purpose

Composite pattern composes objects into tree structures to represent part-whole hierarchies. It lets clients treat individual objects and compositions uniformly.

### Problem it Solves

- Need to represent part-whole hierarchies
- Want clients to ignore difference between compositions and individual objects
- Tree-like structures with uniform treatment

### Implementation

```typescript
// Component interface
interface FileSystemComponent {
  getName(): string;
  getSize(): number;
  showDetails(indent?: number): void;
  add?(component: FileSystemComponent): void;
  remove?(component: FileSystemComponent): void;
  find?(name: string): FileSystemComponent | null;
  getPath?(): string;
}

// Leaf
class File implements FileSystemComponent {
  private name: string;
  private size: number;
  private extension: string;
  private parent: Directory | null = null;

  constructor(name: string, size: number) {
    this.name = name;
    this.size = size;
    this.extension = this.extractExtension(name);
  }

  private extractExtension(fileName: string): string {
    const lastDot = fileName.lastIndexOf(".");
    return lastDot > 0 ? fileName.substring(lastDot + 1) : "";
  }

  public getName(): string {
    return this.name;
  }

  public getSize(): number {
    return this.size;
  }

  public getExtension(): string {
    return this.extension;
  }

  public setParent(parent: Directory): void {
    this.parent = parent;
  }

  public getPath(): string {
    if (this.parent) {
      return `${this.parent.getPath()}/${this.name}`;
    }
    return this.name;
  }

  public showDetails(indent: number = 0): void {
    const spaces = "  ".repeat(indent);
    console.log(
      `${spaces}📄 File: ${this.name} (${this.formatSize(this.size)})`
    );
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

// Composite
class Directory implements FileSystemComponent {
  private name: string;
  private components: FileSystemComponent[] = [];
  private parent: Directory | null = null;

  constructor(name: string) {
    this.name = name;
  }

  public getName(): string {
    return this.name;
  }

  public getSize(): number {
    return this.components.reduce(
      (total, component) => total + component.getSize(),
      0
    );
  }

  public setParent(parent: Directory): void {
    this.parent = parent;
  }

  public getPath(): string {
    if (this.parent) {
      return `${this.parent.getPath()}/${this.name}`;
    }
    return this.name;
  }

  public add(component: FileSystemComponent): void {
    this.components.push(component);
    if (component instanceof File || component instanceof Directory) {
      component.setParent(this);
    }
  }

  public remove(component: FileSystemComponent): void {
    const index = this.components.indexOf(component);
    if (index > -1) {
      this.components.splice(index, 1);
    }
  }

  public find(name: string): FileSystemComponent | null {
    // Search in current directory
    for (const component of this.components) {
      if (component.getName() === name) {
        return component;
      }
    }

    // Search recursively in subdirectories
    for (const component of this.components) {
      if (component instanceof Directory) {
        const found = component.find(name);
        if (found) {
          return found;
        }
      }
    }

    return null;
  }

  public getComponents(): FileSystemComponent[] {
    return [...this.components]; // Return a copy
  }

  public getFileCount(): number {
    let count = 0;
    for (const component of this.components) {
      if (component instanceof File) {
        count++;
      } else if (component instanceof Directory) {
        count += component.getFileCount();
      }
    }
    return count;
  }

  public getDirectoryCount(): number {
    let count = 0;
    for (const component of this.components) {
      if (component instanceof Directory) {
        count += 1 + component.getDirectoryCount();
      }
    }
    return count;
  }

  public showDetails(indent: number = 0): void {
    const spaces = "  ".repeat(indent);
    const fileCount = this.getFileCount();
    const dirCount = this.getDirectoryCount();

    console.log(
      `${spaces}📁 Directory: ${this.name} (${this.formatSize(
        this.getSize()
      )}, ${fileCount} files, ${dirCount} subdirs)`
    );

    // Sort components: directories first, then files
    const sortedComponents = [...this.components].sort((a, b) => {
      if (a instanceof Directory && b instanceof File) return -1;
      if (a instanceof File && b instanceof Directory) return 1;
      return a.getName().localeCompare(b.getName());
    });

    for (const component of sortedComponents) {
      component.showDetails(indent + 1);
    }
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

// Specialized file types
class ImageFile extends File {
  private width: number;
  private height: number;

  constructor(name: string, size: number, width: number, height: number) {
    super(name, size);
    this.width = width;
    this.height = height;
  }

  public showDetails(indent: number = 0): void {
    const spaces = "  ".repeat(indent);
    console.log(
      `${spaces}🖼️  Image: ${this.getName()} (${this.formatSize(
        this.getSize()
      )}, ${this.width}x${this.height})`
    );
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

class DocumentFile extends File {
  private pageCount: number;

  constructor(name: string, size: number, pageCount: number) {
    super(name, size);
    this.pageCount = pageCount;
  }

  public showDetails(indent: number = 0): void {
    const spaces = "  ".repeat(indent);
    console.log(
      `${spaces}📃 Document: ${this.getName()} (${this.formatSize(
        this.getSize()
      )}, ${this.pageCount} pages)`
    );
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

// Usage
function demonstrateComposite() {
  // Create directory structure
  const root = new Directory("root");
  const home = new Directory("home");
  const user = new Directory("user");
  const documents = new Directory("Documents");
  const pictures = new Directory("Pictures");

  // Create files
  const readme = new File("README.md", 1024);
  const config = new File("config.json", 512);
  const report = new DocumentFile("report.pdf", 2048000, 25);
  const presentation = new DocumentFile("presentation.pptx", 5120000, 15);
  const photo1 = new ImageFile("vacation.jpg", 3072000, 1920, 1080);
  const photo2 = new ImageFile("family.png", 1536000, 1280, 720);

  // Build directory structure
  documents.add(report);
  documents.add(presentation);
  pictures.add(photo1);
  pictures.add(photo2);

  user.add(documents);
  user.add(pictures);
  user.add(readme);

  home.add(user);
  root.add(home);
  root.add(config);

  // Display the structure
  console.log("File System Structure:");
  root.showDetails();

  console.log(
    `\nTotal size: ${(root.getSize() / (1024 * 1024)).toFixed(2)} MB`
  );
  console.log(`Total files: ${root.getFileCount()}`);
  console.log(`Total directories: ${root.getDirectoryCount()}`);

  // Search for files
  console.log("\nSearching for files:");
  const foundFile = root.find("vacation.jpg");
  if (foundFile) {
    console.log(`Found: ${foundFile.getName()} at ${foundFile.getPath?.()}`);
  }

  const foundDir = root.find("Documents");
  if (foundDir) {
    console.log(`Found directory: ${foundDir.getName()}`);
    foundDir.showDetails();
  }
}

// demonstrateComposite();
```

### When to Use

- Represent part-whole hierarchies
- Want uniform treatment of individual and composite objects
- Tree structures (file systems, UI components, organizational charts)

### Pros and Cons

**Pros:**

- Simplifies client code
- Easy to add new component types
- Flexible tree structures

**Cons:**

- Can make design overly general
- Difficult to restrict component types

### Real-world Examples

- File system structures
- GUI component hierarchies (Swing/AWT)
- Organization charts
- Menu systems

### Interview Questions

1. **Q: How does Composite pattern help with tree structures?**
   A: It allows uniform treatment of leaf and composite nodes, simplifying client code.

2. **Q: What's the key benefit of Composite pattern?**
   A: Clients can treat individual objects and compositions uniformly.

---

## Decorator Pattern

### Definition and Purpose

Decorator pattern attaches additional responsibilities to objects dynamically. It provides a flexible alternative to subclassing for extending functionality.

### Problem it Solves

- Need to add responsibilities to objects dynamically
- Extension by subclassing is impractical
- Want to add features without altering structure

### Implementation

```typescript
// Component interface
interface Coffee {
  getCost(): number;
  getDescription(): string;
  getIngredients(): string[];
  getSize(): "small" | "medium" | "large";
}

// Concrete component
class SimpleCoffee implements Coffee {
  private size: "small" | "medium" | "large";

  constructor(size: "small" | "medium" | "large" = "medium") {
    this.size = size;
  }

  public getCost(): number {
    const baseCost = 2.0;
    const sizeMultiplier = { small: 0.8, medium: 1.0, large: 1.3 };
    return baseCost * sizeMultiplier[this.size];
  }

  public getDescription(): string {
    return `${this.size} coffee`;
  }

  public getIngredients(): string[] {
    return ["coffee beans", "water"];
  }

  public getSize(): "small" | "medium" | "large" {
    return this.size;
  }
}

// Base decorator
abstract class CoffeeDecorator implements Coffee {
  protected coffee: Coffee;

  constructor(coffee: Coffee) {
    this.coffee = coffee;
  }

  public getCost(): number {
    return this.coffee.getCost();
  }

  public getDescription(): string {
    return this.coffee.getDescription();
  }

  public getIngredients(): string[] {
    return this.coffee.getIngredients();
  }

  public getSize(): "small" | "medium" | "large" {
    return this.coffee.getSize();
  }
}

// Concrete decorators
class MilkDecorator extends CoffeeDecorator {
  private milkType: "whole" | "skim" | "almond" | "oat";

  constructor(
    coffee: Coffee,
    milkType: "whole" | "skim" | "almond" | "oat" = "whole"
  ) {
    super(coffee);
    this.milkType = milkType;
  }

  public getCost(): number {
    const milkCosts = { whole: 0.5, skim: 0.5, almond: 0.7, oat: 0.8 };
    return super.getCost() + milkCosts[this.milkType];
  }

  public getDescription(): string {
    return `${super.getDescription()} with ${this.milkType} milk`;
  }

  public getIngredients(): string[] {
    return [...super.getIngredients(), `${this.milkType} milk`];
  }
}

class SugarDecorator extends CoffeeDecorator {
  private packets: number;

  constructor(coffee: Coffee, packets: number = 1) {
    super(coffee);
    this.packets = Math.max(1, packets);
  }

  public getCost(): number {
    return super.getCost() + 0.1 * this.packets;
  }

  public getDescription(): string {
    const sugarText = this.packets === 1 ? "sugar" : `${this.packets} sugars`;
    return `${super.getDescription()} with ${sugarText}`;
  }

  public getIngredients(): string[] {
    return [...super.getIngredients(), `sugar (${this.packets} packets)`];
  }
}

class WhippedCreamDecorator extends CoffeeDecorator {
  constructor(coffee: Coffee) {
    super(coffee);
  }

  public getCost(): number {
    return super.getCost() + 0.7;
  }

  public getDescription(): string {
    return `${super.getDescription()} with whipped cream`;
  }

  public getIngredients(): string[] {
    return [...super.getIngredients(), "whipped cream"];
  }
}

class VanillaSyrupDecorator extends CoffeeDecorator {
  private pumps: number;

  constructor(coffee: Coffee, pumps: number = 1) {
    super(coffee);
    this.pumps = Math.max(1, pumps);
  }

  public getCost(): number {
    return super.getCost() + 0.3 * this.pumps;
  }

  public getDescription(): string {
    const syrupText =
      this.pumps === 1 ? "vanilla syrup" : `${this.pumps} pumps vanilla syrup`;
    return `${super.getDescription()} with ${syrupText}`;
  }

  public getIngredients(): string[] {
    return [...super.getIngredients(), `vanilla syrup (${this.pumps} pumps)`];
  }
}

class ChocolateDecorator extends CoffeeDecorator {
  private type: "dark" | "milk" | "white";

  constructor(coffee: Coffee, type: "dark" | "milk" | "white" = "milk") {
    super(coffee);
    this.type = type;
  }

  public getCost(): number {
    return super.getCost() + 0.6;
  }

  public getDescription(): string {
    return `${super.getDescription()} with ${this.type} chocolate`;
  }

  public getIngredients(): string[] {
    return [...super.getIngredients(), `${this.type} chocolate`];
  }
}

// Coffee builder using decorators
class CoffeeBuilder {
  private coffee: Coffee;

  constructor(size: "small" | "medium" | "large" = "medium") {
    this.coffee = new SimpleCoffee(size);
  }

  public addMilk(
    type: "whole" | "skim" | "almond" | "oat" = "whole"
  ): CoffeeBuilder {
    this.coffee = new MilkDecorator(this.coffee, type);
    return this;
  }

  public addSugar(packets: number = 1): CoffeeBuilder {
    this.coffee = new SugarDecorator(this.coffee, packets);
    return this;
  }

  public addWhippedCream(): CoffeeBuilder {
    this.coffee = new WhippedCreamDecorator(this.coffee);
    return this;
  }

  public addVanillaSyrup(pumps: number = 1): CoffeeBuilder {
    this.coffee = new VanillaSyrupDecorator(this.coffee, pumps);
    return this;
  }

  public addChocolate(type: "dark" | "milk" | "white" = "milk"): CoffeeBuilder {
    this.coffee = new ChocolateDecorator(this.coffee, type);
    return this;
  }

  public build(): Coffee {
    return this.coffee;
  }
}

// Modern functional approach with decorators
type CoffeeEnhancer = (coffee: Coffee) => Coffee;

const withMilk =
  (type: "whole" | "skim" | "almond" | "oat" = "whole"): CoffeeEnhancer =>
  (coffee: Coffee) =>
    new MilkDecorator(coffee, type);

const withSugar =
  (packets: number = 1): CoffeeEnhancer =>
  (coffee: Coffee) =>
    new SugarDecorator(coffee, packets);

const withWhippedCream: CoffeeEnhancer = (coffee: Coffee) =>
  new WhippedCreamDecorator(coffee);

const withVanillaSyrup =
  (pumps: number = 1): CoffeeEnhancer =>
  (coffee: Coffee) =>
    new VanillaSyrupDecorator(coffee, pumps);

const withChocolate =
  (type: "dark" | "milk" | "white" = "milk"): CoffeeEnhancer =>
  (coffee: Coffee) =>
    new ChocolateDecorator(coffee, type);

function enhanceCoffee(
  baseCoffee: Coffee,
  ...enhancers: CoffeeEnhancer[]
): Coffee {
  return enhancers.reduce((coffee, enhancer) => enhancer(coffee), baseCoffee);
}

// Usage examples
function demonstrateDecorator() {
  // Traditional approach
  console.log("=== Traditional Decorator Approach ===");
  let coffee = new SimpleCoffee("large");
  coffee = new MilkDecorator(coffee, "oat");
  coffee = new SugarDecorator(coffee, 2);
  coffee = new WhippedCreamDecorator(coffee);

  console.log(`Order: ${coffee.getDescription()}`);
  console.log(`Cost: $${coffee.getCost().toFixed(2)}`);
  console.log(`Ingredients: ${coffee.getIngredients().join(", ")}`);

  // Builder approach
  console.log("\n=== Builder Approach ===");
  const builderCoffee = new CoffeeBuilder("medium")
    .addMilk("almond")
    .addVanillaSyrup(2)
    .addChocolate("dark")
    .build();

  console.log(`Order: ${builderCoffee.getDescription()}`);
  console.log(`Cost: $${builderCoffee.getCost().toFixed(2)}`);
  console.log(`Ingredients: ${builderCoffee.getIngredients().join(", ")}`);

  // Functional approach
  console.log("\n=== Functional Approach ===");
  const functionalCoffee = enhanceCoffee(
    new SimpleCoffee("small"),
    withMilk("skim"),
    withSugar(1),
    withVanillaSyrup(1),
    withWhippedCream
  );

  console.log(`Order: ${functionalCoffee.getDescription()}`);
  console.log(`Cost: $${functionalCoffee.getCost().toFixed(2)}`);
  console.log(`Ingredients: ${functionalCoffee.getIngredients().join(", ")}`);

  // Multiple orders
  console.log("\n=== Multiple Orders ===");
  const orders = [
    new CoffeeBuilder("large").addMilk("whole").addSugar(1).build(),
    new CoffeeBuilder("medium")
      .addMilk("oat")
      .addVanillaSyrup(2)
      .addWhippedCream()
      .build(),
    enhanceCoffee(
      new SimpleCoffee("small"),
      withChocolate("dark"),
      withSugar(2)
    ),
  ];

  orders.forEach((order, index) => {
    console.log(
      `Order ${index + 1}: ${order.getDescription()} - $${order
        .getCost()
        .toFixed(2)}`
    );
  });

  const totalCost = orders.reduce((sum, order) => sum + order.getCost(), 0);
  console.log(`Total: $${totalCost.toFixed(2)}`);
}

// demonstrateDecorator();
```

### When to Use

- Add responsibilities to objects dynamically
- Extension by subclassing is impractical
- Want to add features without altering structure
- Multiple optional features that can be combined

### Pros and Cons

**Pros:**

- More flexible than inheritance
- Responsibilities can be added/removed at runtime
- Avoids feature-laden classes high up in hierarchy

**Cons:**

- Can result in many small objects
- Decorators and components aren't identical
- Complex to configure

### Real-world Examples

- Java I/O streams (`BufferedReader`, `FileReader`)
- GUI component decorators
- Web request/response filters
- Caching decorators

### Interview Questions

1. **Q: How does Decorator differ from inheritance?**
   A: Decorator adds behavior at runtime; inheritance adds behavior at compile time.

2. **Q: When would you use Decorator over subclassing?**
   A: When you need dynamic behavior addition or have many optional features.

---

## Facade Pattern

### Definition and Purpose

Facade pattern provides a unified interface to a set of interfaces in a subsystem. It defines a higher-level interface that makes the subsystem easier to use.

### Problem it Solves

- Complex subsystem with many interfaces
- Want to provide simple interface to complex functionality
- Decouple clients from subsystem components

### Implementation

```typescript
// Subsystem classes
class CPU {
  private frequency: number;
  private cores: number;
  private temperature: number = 25;

  constructor(frequency: number = 3.2, cores: number = 4) {
    this.frequency = frequency;
    this.cores = cores;
  }

  public freeze(): void {
    console.log(`CPU (${this.cores} cores @ ${this.frequency}GHz) frozen`);
    this.temperature = 20;
  }

  public jump(position: number): void {
    console.log(`CPU jumped to memory position ${position}`);
  }

  public execute(): void {
    console.log("CPU executing instructions");
    this.temperature += 15;
  }

  public getTemperature(): number {
    return this.temperature;
  }

  public getStatus(): string {
    return `CPU: ${this.cores} cores @ ${this.frequency}GHz, temp: ${this.temperature}°C`;
  }
}

class Memory {
  private capacity: number;
  private used: number = 0;
  private data: Map<number, Uint8Array> = new Map();

  constructor(capacity: number = 16) {
    this.capacity = capacity; // GB
  }

  public load(position: number, data: Uint8Array): void {
    console.log(`Memory: Loading ${data.length} bytes at position ${position}`);
    this.data.set(position, data);
    this.used += data.length;
  }

  public read(position: number): Uint8Array | undefined {
    return this.data.get(position);
  }

  public getUsage(): { used: number; total: number; percentage: number } {
    const totalBytes = this.capacity * 1024 * 1024 * 1024;
    return {
      used: this.used,
      total: totalBytes,
      percentage: (this.used / totalBytes) * 100,
    };
  }

  public getStatus(): string {
    const usage = this.getUsage();
    return `Memory: ${usage.percentage.toFixed(1)}% used (${
      this.capacity
    }GB total)`;
  }
}

class HardDrive {
  private capacity: number;
  private rpm: number;
  private data: Map<number, Uint8Array> = new Map();

  constructor(capacity: number = 1000, rpm: number = 7200) {
    this.capacity = capacity; // GB
    this.rpm = rpm;
  }

  public read(lba: number, size: number): Uint8Array {
    console.log(
      `HardDrive: Reading ${size} bytes from LBA ${lba} (${this.rpm} RPM)`
    );

    // Simulate reading data
    const data = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      data[i] = Math.floor(Math.random() * 256);
    }

    return data;
  }

  public write(lba: number, data: Uint8Array): void {
    console.log(`HardDrive: Writing ${data.length} bytes to LBA ${lba}`);
    this.data.set(lba, data);
  }

  public getStatus(): string {
    return `HardDrive: ${this.capacity}GB @ ${this.rpm} RPM`;
  }
}

class GraphicsCard {
  private memory: number;
  private model: string;

  constructor(model: string = "Generic GPU", memory: number = 8) {
    this.model = model;
    this.memory = memory;
  }

  public initialize(): void {
    console.log(
      `Graphics: Initializing ${this.model} with ${this.memory}GB VRAM`
    );
  }

  public loadDrivers(): void {
    console.log("Graphics: Loading display drivers");
  }

  public setResolution(width: number, height: number): void {
    console.log(`Graphics: Setting resolution to ${width}x${height}`);
  }

  public getStatus(): string {
    return `Graphics: ${this.model} (${this.memory}GB VRAM)`;
  }
}

class NetworkCard {
  private speed: number;
  private isConnected: boolean = false;

  constructor(speed: number = 1000) {
    this.speed = speed; // Mbps
  }

  public connect(): void {
    console.log(`Network: Connecting at ${this.speed} Mbps`);
    this.isConnected = true;
  }

  public disconnect(): void {
    console.log("Network: Disconnecting");
    this.isConnected = false;
  }

  public getStatus(): string {
    const status = this.isConnected ? "Connected" : "Disconnected";
    return `Network: ${status} (${this.speed} Mbps)`;
  }
}

// Facade
class ComputerFacade {
  private cpu: CPU;
  private memory: Memory;
  private hardDrive: HardDrive;
  private graphics: GraphicsCard;
  private network: NetworkCard;
  private isRunning: boolean = false;

  constructor(config?: {
    cpuCores?: number;
    cpuFrequency?: number;
    memoryGB?: number;
    storageGB?: number;
    graphicsModel?: string;
    graphicsMemory?: number;
    networkSpeed?: number;
  }) {
    this.cpu = new CPU(config?.cpuFrequency, config?.cpuCores);
    this.memory = new Memory(config?.memoryGB);
    this.hardDrive = new HardDrive(config?.storageGB);
    this.graphics = new GraphicsCard(
      config?.graphicsModel,
      config?.graphicsMemory
    );
    this.network = new NetworkCard(config?.networkSpeed);
  }

  public start(): void {
    console.log("=== Computer Startup Sequence ===");

    try {
      // Boot sequence
      this.cpu.freeze();

      // Load boot sector
      const bootData = this.hardDrive.read(0, 1024);
      this.memory.load(0, bootData);

      // Initialize graphics
      this.graphics.initialize();
      this.graphics.loadDrivers();
      this.graphics.setResolution(1920, 1080);

      // Start CPU execution
      this.cpu.jump(0);
      this.cpu.execute();

      // Connect to network
      this.network.connect();

      this.isRunning = true;
      console.log("✅ Computer started successfully!");
    } catch (error) {
      console.error("❌ Computer startup failed:", error);
      this.isRunning = false;
    }
  }

  public shutdown(): void {
    console.log("=== Computer Shutdown Sequence ===");

    this.network.disconnect();
    this.cpu.freeze();
    this.isRunning = false;

    console.log("✅ Computer shut down successfully!");
  }

  public restart(): void {
    console.log("=== Computer Restart ===");
    if (this.isRunning) {
      this.shutdown();
    }
    setTimeout(() => this.start(), 1000);
  }

  public getSystemStatus(): {
    isRunning: boolean;
    components: string[];
    temperature: number;
    memoryUsage: any;
  } {
    return {
      isRunning: this.isRunning,
      components: [
        this.cpu.getStatus(),
        this.memory.getStatus(),
        this.hardDrive.getStatus(),
        this.graphics.getStatus(),
        this.network.getStatus(),
      ],
      temperature: this.cpu.getTemperature(),
      memoryUsage: this.memory.getUsage(),
    };
  }

  public installSoftware(name: string, size: number): void {
    console.log(`Installing ${name} (${size}MB)...`);

    const data = new Uint8Array(size * 1024 * 1024);
    this.hardDrive.write(Math.floor(Math.random() * 1000), data);

    console.log(`✅ ${name} installed successfully`);
  }

  public runDiagnostics(): void {
    console.log("=== System Diagnostics ===");
    const status = this.getSystemStatus();

    console.log(`System Status: ${status.isRunning ? "Running" : "Stopped"}`);
    console.log(`CPU Temperature: ${status.temperature}°C`);
    console.log(`Memory Usage: ${status.memoryUsage.percentage.toFixed(1)}%`);

    status.components.forEach((component) => console.log(component));

    // Health checks
    if (status.temperature > 80) {
      console.warn("⚠️  CPU temperature is high!");
    }
    if (status.memoryUsage.percentage > 90) {
      console.warn("⚠️  Memory usage is high!");
    }
  }
}

// Advanced facade for different computer types
class GamingComputerFacade extends ComputerFacade {
  constructor() {
    super({
      cpuCores: 8,
      cpuFrequency: 4.5,
      memoryGB: 32,
      storageGB: 2000,
      graphicsModel: "RTX 4080",
      graphicsMemory: 16,
      networkSpeed: 1000,
    });
  }

  public startGaming(): void {
    console.log("🎮 Optimizing for gaming performance...");
    this.start();
    console.log("🎮 Gaming mode activated!");
  }
}

class ServerComputerFacade extends ComputerFacade {
  constructor() {
    super({
      cpuCores: 16,
      cpuFrequency: 3.8,
      memoryGB: 128,
      storageGB: 10000,
      graphicsModel: "Server GPU",
      graphicsMemory: 4,
      networkSpeed: 10000,
    });
  }

  public startServer(): void {
    console.log("🖥️  Starting server configuration...");
    this.start();
    console.log("🖥️  Server is ready to accept connections!");
  }
}

// Usage
function demonstrateFacade() {
  // Basic computer
  console.log("=== Basic Computer ===");
  const basicComputer = new ComputerFacade();
  basicComputer.start();
  basicComputer.installSoftware("Office Suite", 500);
  basicComputer.runDiagnostics();

  // Gaming computer
  console.log("\n=== Gaming Computer ===");
  const gamingPC = new GamingComputerFacade();
  gamingPC.startGaming();
  gamingPC.installSoftware("AAA Game", 50000);
  gamingPC.runDiagnostics();

  // Server
  console.log("\n=== Server Computer ===");
  const server = new ServerComputerFacade();
  server.startServer();
  server.runDiagnostics();

  // Demonstrate restart
  console.log("\n=== Restart Demo ===");
  basicComputer.restart();
}

// demonstrateFacade();
```

### When to Use

- Provide simple interface to complex subsystem
- Layer your subsystems
- Decouple clients from subsystem components
- Wrap poorly designed APIs

### Pros and Cons

**Pros:**

- Simplifies interface to complex subsystem
- Promotes loose coupling
- Easier to use and understand

**Cons:**

- Can become a god object
- May limit access to advanced features

### Real-world Examples

- Database access layers
- API wrappers
- Service layers in enterprise applications
- Framework facades (Spring's JdbcTemplate)

### Interview Questions

1. **Q: How does Facade differ from Adapter?**
   A: Facade simplifies interface to complex subsystem; Adapter makes incompatible interfaces compatible.

2. **Q: Can Facade limit functionality?**
   A: Yes, it may hide advanced features for the sake of simplicity.

---

## Flyweight Pattern

### Definition and Purpose

Flyweight pattern minimizes memory usage by sharing efficiently among similar objects. It separates intrinsic (shared) state from extrinsic (context-specific) state.

### Problem it Solves

- Large numbers of similar objects consume too much memory
- Object creation is expensive
- Most object state can be made extrinsic

### Implementation

```typescript
// Flyweight interface
interface TreeType {
  render(x: number, y: number, color: string, size: number): void;
  getMemoryUsage(): number;
  getName(): string;
}

// Concrete flyweight
class TreeTypeFlyweight implements TreeType {
  private name: string;
  private sprite: string; // Intrinsic state (shared)
  private texture: string; // Intrinsic state (shared)
  private baseSize: number; // Intrinsic state (shared)

  constructor(name: string, sprite: string, texture: string, baseSize: number) {
    this.name = name;
    this.sprite = sprite;
    this.texture = texture;
    this.baseSize = baseSize;
    console.log(`🌳 Created new tree type: ${name}`);
  }

  public render(x: number, y: number, color: string, size: number): void {
    const actualSize = this.baseSize * size;
    console.log(
      `Rendering ${this.name} tree at (${x}, ${y}) - Color: ${color}, Size: ${actualSize}px`
    );
    console.log(`  Sprite: ${this.sprite}, Texture: ${this.texture}`);
  }

  public getMemoryUsage(): number {
    // Simulate memory usage calculation
    return this.name.length + this.sprite.length + this.texture.length + 8; // bytes
  }

  public getName(): string {
    return this.name;
  }
}

// Flyweight factory
class TreeTypeFactory {
  private static treeTypes: Map<string, TreeType> = new Map();
  private static creationCount: number = 0;

  public static getTreeType(
    name: string,
    sprite: string,
    texture: string,
    baseSize: number
  ): TreeType {
    const key = `${name}-${sprite}-${texture}`;
    let treeType = this.treeTypes.get(key);

    if (!treeType) {
      treeType = new TreeTypeFlyweight(name, sprite, texture, baseSize);
      this.treeTypes.set(key, treeType);
      this.creationCount++;
    }

    return treeType;
  }

  public static getCreatedTreeTypesCount(): number {
    return this.treeTypes.size;
  }

  public static getTotalMemoryUsage(): number {
    let total = 0;
    this.treeTypes.forEach((treeType) => {
      total += treeType.getMemoryUsage();
    });
    return total;
  }

  public static getStatistics(): {
    typesCreated: number;
    totalMemoryUsage: number;
    averageMemoryPerType: number;
  } {
    const count = this.getCreatedTreeTypesCount();
    const totalMemory = this.getTotalMemoryUsage();
    return {
      typesCreated: count,
      totalMemoryUsage: totalMemory,
      averageMemoryPerType: count > 0 ? totalMemory / count : 0,
    };
  }

  public static reset(): void {
    this.treeTypes.clear();
    this.creationCount = 0;
  }
}

// Context
class Tree {
  private x: number; // Extrinsic state
  private y: number; // Extrinsic state
  private color: string; // Extrinsic state
  private size: number; // Extrinsic state (size multiplier)
  private age: number; // Extrinsic state
  private treeType: TreeType; // Reference to flyweight

  constructor(
    x: number,
    y: number,
    color: string,
    size: number,
    age: number,
    treeType: TreeType
  ) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.size = size;
    this.age = age;
    this.treeType = treeType;
  }

  public render(): void {
    this.treeType.render(this.x, this.y, this.color, this.size);
  }

  public move(deltaX: number, deltaY: number): void {
    this.x += deltaX;
    this.y += deltaY;
  }

  public grow(): void {
    this.age++;
    this.size *= 1.01; // Grow by 1%
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  public getAge(): number {
    return this.age;
  }

  public getTreeType(): string {
    return this.treeType.getName();
  }
}

// Forest (client)
class Forest {
  private trees: Tree[] = [];
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  public plantTree(
    x: number,
    y: number,
    name: string,
    color: string,
    sprite: string,
    texture: string,
    baseSize: number
  ): void {
    if (x < 0 || x > this.width || y < 0 || y > this.height) {
      console.warn(
        `Cannot plant tree at (${x}, ${y}) - outside forest boundaries`
      );
      return;
    }

    const treeType = TreeTypeFactory.getTreeType(
      name,
      sprite,
      texture,
      baseSize
    );
    const size = 0.8 + Math.random() * 0.4; // Random size between 0.8 and 1.2
    const age = Math.floor(Math.random() * 10); // Random age 0-9 years
    const tree = new Tree(x, y, color, size, age, treeType);
    this.trees.push(tree);
  }

  public plantRandomForest(treeCount: number): void {
    const treeTypes = [
      {
        name: "Oak",
        sprite: "oak.png",
        texture: "bark_rough.jpg",
        baseSize: 50,
        colors: ["brown", "dark-brown"],
      },
      {
        name: "Pine",
        sprite: "pine.png",
        texture: "bark_smooth.jpg",
        baseSize: 60,
        colors: ["green", "dark-green"],
      },
      {
        name: "Birch",
        sprite: "birch.png",
        texture: "bark_white.jpg",
        baseSize: 40,
        colors: ["white", "light-gray"],
      },
      {
        name: "Maple",
        sprite: "maple.png",
        texture: "bark_medium.jpg",
        baseSize: 45,
        colors: ["red", "orange", "yellow"],
      },
    ];

    for (let i = 0; i < treeCount; i++) {
      const x = Math.floor(Math.random() * this.width);
      const y = Math.floor(Math.random() * this.height);
      const typeInfo = treeTypes[Math.floor(Math.random() * treeTypes.length)];
      const color =
        typeInfo.colors[Math.floor(Math.random() * typeInfo.colors.length)];

      this.plantTree(
        x,
        y,
        typeInfo.name,
        color,
        typeInfo.sprite,
        typeInfo.texture,
        typeInfo.baseSize
      );
    }
  }

  public render(): void {
    console.log(
      `\n🌲 Rendering forest (${this.width}x${this.height}) with ${this.trees.length} trees:`
    );
    this.trees.forEach((tree, index) => {
      if (index < 5) {
        // Only show first 5 for brevity
        tree.render();
      }
    });
    if (this.trees.length > 5) {
      console.log(`... and ${this.trees.length - 5} more trees`);
    }
  }

  public simulateGrowth(): void {
    console.log("\n🌱 Simulating forest growth...");
    this.trees.forEach((tree) => tree.grow());
  }

  public getStatistics(): {
    totalTrees: number;
    uniqueTreeTypes: number;
    memoryUsage: number;
    memoryPerTree: number;
    memoryWithoutFlyweight: number;
    memorySaved: number;
  } {
    const factoryStats = TreeTypeFactory.getStatistics();
    const totalTrees = this.trees.length;
    const memoryUsage = factoryStats.totalMemoryUsage;

    // Calculate memory usage without flyweight pattern
    const avgMemoryPerTreeType = factoryStats.averageMemoryPerType;
    const memoryWithoutFlyweight = totalTrees * avgMemoryPerTreeType;

    return {
      totalTrees,
      uniqueTreeTypes: factoryStats.typesCreated,
      memoryUsage,
      memoryPerTree: totalTrees > 0 ? memoryUsage / totalTrees : 0,
      memoryWithoutFlyweight,
      memorySaved: memoryWithoutFlyweight - memoryUsage,
    };
  }

  public getTreesByType(): Map<string, number> {
    const typeCount = new Map<string, number>();
    this.trees.forEach((tree) => {
      const type = tree.getTreeType();
      typeCount.set(type, (typeCount.get(type) || 0) + 1);
    });
    return typeCount;
  }
}

// Advanced example: Character system in a game
interface Character {
  render(x: number, y: number, weapon: string, armor: string): void;
  getType(): string;
}

class CharacterType implements Character {
  private type: string;
  private baseSprite: string;
  private animations: string[];

  constructor(type: string, baseSprite: string, animations: string[]) {
    this.type = type;
    this.baseSprite = baseSprite;
    this.animations = animations;
    console.log(`👤 Created character type: ${type}`);
  }

  public render(x: number, y: number, weapon: string, armor: string): void {
    console.log(
      `Rendering ${this.type} at (${x}, ${y}) with ${weapon} and ${armor}`
    );
  }

  public getType(): string {
    return this.type;
  }
}

class CharacterFactory {
  private static characters: Map<string, Character> = new Map();

  public static getCharacter(
    type: string,
    sprite: string,
    animations: string[]
  ): Character {
    let character = this.characters.get(type);
    if (!character) {
      character = new CharacterType(type, sprite, animations);
      this.characters.set(type, character);
    }
    return character;
  }

  public static getCreatedTypesCount(): number {
    return this.characters.size;
  }
}

// Usage
function demonstrateFlyweight() {
  console.log("=== Flyweight Pattern Demo ===");

  // Create a forest
  const forest = new Forest(1000, 1000);

  // Plant some trees manually
  forest.plantTree(100, 100, "Oak", "brown", "oak.png", "bark_rough.jpg", 50);
  forest.plantTree(
    200,
    150,
    "Oak",
    "dark-brown",
    "oak.png",
    "bark_rough.jpg",
    50
  );
  forest.plantTree(
    300,
    200,
    "Pine",
    "green",
    "pine.png",
    "bark_smooth.jpg",
    60
  );

  // Plant a random forest
  forest.plantRandomForest(10000);

  // Render forest (showing only first few)
  forest.render();

  // Show statistics
  const stats = forest.getStatistics();
  console.log("\n📊 Forest Statistics:");
  console.log(`Total trees: ${stats.totalTrees}`);
  console.log(`Unique tree types: ${stats.uniqueTreeTypes}`);
  console.log(`Memory usage with flyweight: ${stats.memoryUsage} bytes`);
  console.log(`Memory per tree: ${stats.memoryPerTree.toFixed(2)} bytes`);
  console.log(
    `Memory without flyweight: ${stats.memoryWithoutFlyweight} bytes`
  );
  console.log(
    `Memory saved: ${stats.memorySaved} bytes (${(
      (stats.memorySaved / stats.memoryWithoutFlyweight) *
      100
    ).toFixed(1)}%)`
  );

  // Show tree distribution
  console.log("\n🌳 Tree distribution:");
  const treesByType = forest.getTreesByType();
  treesByType.forEach((count, type) => {
    console.log(`${type}: ${count} trees`);
  });

  // Simulate growth
  forest.simulateGrowth();

  // Character example
  console.log("\n=== Character Flyweight Example ===");
  const warrior1 = CharacterFactory.getCharacter("Warrior", "warrior.png", [
    "attack",
    "defend",
  ]);
  const warrior2 = CharacterFactory.getCharacter("Warrior", "warrior.png", [
    "attack",
    "defend",
  ]);
  const mage = CharacterFactory.getCharacter("Mage", "mage.png", [
    "cast",
    "teleport",
  ]);

  warrior1.render(10, 20, "sword", "plate armor");
  warrior2.render(30, 40, "axe", "chain mail");
  mage.render(50, 60, "staff", "robes");

  console.log(
    `Character types created: ${CharacterFactory.getCreatedTypesCount()}`
  );
}

// demonstrateFlyweight();
```

### When to Use

- Application uses large numbers of similar objects
- Storage costs are high due to object quantity
- Most object state can be made extrinsic
- Object groups can be replaced by few shared objects

### Pros and Cons

**Pros:**

- Reduces memory consumption
- Improves performance with large object numbers
- Centralizes state management

**Cons:**

- Increases complexity
- May introduce runtime costs for calculating extrinsic state

### Real-world Examples

- Text editors (character objects)
- Game development (particle systems, terrain)
- String pools in programming languages
- GUI component libraries

### Interview Questions

1. **Q: What's the difference between intrinsic and extrinsic state?**
   A: Intrinsic state is shared among flyweights; extrinsic state is passed as parameters.

2. **Q: When would you use Flyweight pattern?**
   A: When you have many similar objects consuming too much memory.

---

## Proxy Pattern

### Definition and Purpose

Proxy pattern provides a placeholder or surrogate for another object to control access to it.

### Problem it Solves

- Control access to another object
- Add additional behavior when accessing an object
- Lazy initialization, access control, caching, logging

### Implementation

```typescript
// Subject interface
interface Image {
  display(): Promise<void>;
  getSize(): Promise<number>;
  getMetadata(): Promise<ImageMetadata>;
}

interface ImageMetadata {
  filename: string;
  width: number;
  height: number;
  format: string;
  size: number;
  lastModified: Date;
}

// Real subject
class RealImage implements Image {
  private filename: string;
  private metadata: ImageMetadata;
  private isLoaded: boolean = false;
  private imageData: Uint8Array | null = null;

  constructor(filename: string) {
    this.filename = filename;
    this.metadata = {
      filename,
      width: 0,
      height: 0,
      format: "",
      size: 0,
      lastModified: new Date(),
    };
  }

  private async loadFromDisk(): Promise<void> {
    if (this.isLoaded) return;

    console.log(`📁 Loading image from disk: ${this.filename}`);

    // Simulate loading time
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Simulate image data
    this.imageData = new Uint8Array(1024 * 1024); // 1MB image
    this.metadata = {
      filename: this.filename,
      width: 1920,
      height: 1080,
      format: this.filename.split(".").pop() || "unknown",
      size: this.imageData.length,
      lastModified: new Date(),
    };

    this.isLoaded = true;
    console.log(
      `✅ Image loaded: ${this.filename} (${this.metadata.width}x${this.metadata.height})`
    );
  }

  public async display(): Promise<void> {
    await this.loadFromDisk();
    console.log(`🖼️  Displaying image: ${this.filename}`);
  }

  public async getSize(): Promise<number> {
    await this.loadFromDisk();
    return this.metadata.size;
  }

  public async getMetadata(): Promise<ImageMetadata> {
    await this.loadFromDisk();
    return { ...this.metadata };
  }
}

// Virtual Proxy (Lazy Loading)
class VirtualImageProxy implements Image {
  private realImage: RealImage | null = null;
  private filename: string;

  constructor(filename: string) {
    this.filename = filename;
    console.log(`🔗 Created proxy for: ${filename}`);
  }

  private getRealImage(): RealImage {
    if (!this.realImage) {
      this.realImage = new RealImage(this.filename);
    }
    return this.realImage;
  }

  public async display(): Promise<void> {
    console.log(`📋 Proxy: Delegating display request for ${this.filename}`);
    await this.getRealImage().display();
  }

  public async getSize(): Promise<number> {
    return await this.getRealImage().getSize();
  }

  public async getMetadata(): Promise<ImageMetadata> {
    return await this.getRealImage().getMetadata();
  }
}

// Protection Proxy (Access Control)
class ProtectedImageProxy implements Image {
  private realImage: RealImage;
  private userRole: "admin" | "user" | "guest";
  private allowedRoles: Set<string>;

  constructor(filename: string, userRole: "admin" | "user" | "guest") {
    this.realImage = new RealImage(filename);
    this.userRole = userRole;
    this.allowedRoles = new Set(["admin", "user"]); // guests can't view images
  }

  private checkAccess(): boolean {
    return this.allowedRoles.has(this.userRole);
  }

  public async display(): Promise<void> {
    if (!this.checkAccess()) {
      console.log(`❌ Access denied: ${this.userRole} cannot view images`);
      throw new Error("Access denied");
    }

    console.log(`🔐 Access granted for ${this.userRole}`);
    await this.realImage.display();
  }

  public async getSize(): Promise<number> {
    if (!this.checkAccess()) {
      throw new Error("Access denied");
    }
    return await this.realImage.getSize();
  }

  public async getMetadata(): Promise<ImageMetadata> {
    if (!this.checkAccess()) {
      throw new Error("Access denied");
    }
    return await this.realImage.getMetadata();
  }
}

// Caching Proxy
class CachingImageProxy implements Image {
  private realImage: RealImage;
  private cache: Map<string, any> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private cacheDuration: number = 5000; // 5 seconds

  constructor(filename: string) {
    this.realImage = new RealImage(filename);
  }

  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    return expiry ? Date.now() < expiry : false;
  }

  private setCache(key: string, value: any): void {
    this.cache.set(key, value);
    this.cacheExpiry.set(key, Date.now() + this.cacheDuration);
  }

  public async display(): Promise<void> {
    const cacheKey = "display";

    if (this.isCacheValid(cacheKey)) {
      console.log(
        `💾 Cache hit: Using cached display for ${this.realImage["filename"]}`
      );
      return;
    }

    console.log(`🔄 Cache miss: Loading and caching display`);
    await this.realImage.display();
    this.setCache(cacheKey, true);
  }

  public async getSize(): Promise<number> {
    const cacheKey = "size";

    if (this.isCacheValid(cacheKey)) {
      console.log(`💾 Cache hit: Returning cached size`);
      return this.cache.get(cacheKey);
    }

    console.log(`🔄 Cache miss: Loading and caching size`);
    const size = await this.realImage.getSize();
    this.setCache(cacheKey, size);
    return size;
  }

  public async getMetadata(): Promise<ImageMetadata> {
    const cacheKey = "metadata";

    if (this.isCacheValid(cacheKey)) {
      console.log(`💾 Cache hit: Returning cached metadata`);
      return this.cache.get(cacheKey);
    }

    console.log(`🔄 Cache miss: Loading and caching metadata`);
    const metadata = await this.realImage.getMetadata();
    this.setCache(cacheKey, metadata);
    return metadata;
  }
}

// Logging Proxy
class LoggingImageProxy implements Image {
  private realImage: RealImage;
  private accessLog: { method: string; timestamp: Date; duration?: number }[] =
    [];

  constructor(filename: string) {
    this.realImage = new RealImage(filename);
  }

  private async logMethodCall<T>(
    methodName: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    console.log(`📝 [${new Date().toISOString()}] Calling ${methodName}`);

    try {
      const result = await operation();
      const duration = Date.now() - startTime;

      this.accessLog.push({
        method: methodName,
        timestamp: new Date(),
        duration,
      });

      console.log(
        `📝 [${new Date().toISOString()}] ${methodName} completed in ${duration}ms`
      );
      return result;
    } catch (error) {
      console.log(
        `📝 [${new Date().toISOString()}] ${methodName} failed: ${error}`
      );
      throw error;
    }
  }

  public async display(): Promise<void> {
    return this.logMethodCall("display", () => this.realImage.display());
  }

  public async getSize(): Promise<number> {
    return this.logMethodCall("getSize", () => this.realImage.getSize());
  }

  public async getMetadata(): Promise<ImageMetadata> {
    return this.logMethodCall("getMetadata", () =>
      this.realImage.getMetadata()
    );
  }

  public getAccessLog(): typeof this.accessLog {
    return [...this.accessLog];
  }
}

// Smart Proxy (combines multiple proxy behaviors)
class SmartImageProxy implements Image {
  private virtualProxy: VirtualImageProxy;
  private cachingProxy: CachingImageProxy | null = null;
  private userRole: "admin" | "user" | "guest";

  constructor(filename: string, userRole: "admin" | "user" | "guest" = "user") {
    this.virtualProxy = new VirtualImageProxy(filename);
    this.userRole = userRole;
  }

  private checkAccess(): boolean {
    return this.userRole !== "guest";
  }

  private getCachingProxy(): CachingImageProxy {
    if (!this.cachingProxy) {
      // Create caching proxy with the real image
      this.cachingProxy = new CachingImageProxy(this.virtualProxy["filename"]);
    }
    return this.cachingProxy;
  }

  public async display(): Promise<void> {
    if (!this.checkAccess()) {
      console.log(`❌ Smart Proxy: Access denied for ${this.userRole}`);
      throw new Error("Access denied");
    }

    console.log(`🧠 Smart Proxy: Processing display request`);
    await this.getCachingProxy().display();
  }

  public async getSize(): Promise<number> {
    if (!this.checkAccess()) {
      throw new Error("Access denied");
    }

    return await this.getCachingProxy().getSize();
  }

  public async getMetadata(): Promise<ImageMetadata> {
    if (!this.checkAccess()) {
      throw new Error("Access denied");
    }

    return await this.getCachingProxy().getMetadata();
  }
}

// Usage examples
async function demonstrateProxy() {
  console.log("=== Proxy Pattern Demonstrations ===\n");

  // Virtual Proxy (Lazy Loading)
  console.log("1. Virtual Proxy (Lazy Loading):");
  const virtualProxy = new VirtualImageProxy("vacation.jpg");
  console.log("Proxy created, but image not loaded yet");
  await virtualProxy.display(); // Image loads here
  await virtualProxy.display(); // Image already loaded

  // Protection Proxy
  console.log("\n2. Protection Proxy (Access Control):");
  const adminImage = new ProtectedImageProxy("secret.jpg", "admin");
  const guestImage = new ProtectedImageProxy("secret.jpg", "guest");

  try {
    await adminImage.display(); // Should work
  } catch (error) {
    console.log(`Admin access failed: ${error.message}`);
  }

  try {
    await guestImage.display(); // Should fail
  } catch (error) {
    console.log(`Guest access failed: ${error.message}`);
  }

  // Caching Proxy
  console.log("\n3. Caching Proxy:");
  const cachingProxy = new CachingImageProxy("large_image.jpg");
  await cachingProxy.getSize(); // Cache miss
  await cachingProxy.getSize(); // Cache hit

  // Wait for cache to expire
  console.log("Waiting for cache to expire...");
  await new Promise((resolve) => setTimeout(resolve, 6000));
  await cachingProxy.getSize(); // Cache miss again

  // Logging Proxy
  console.log("\n4. Logging Proxy:");
  const loggingProxy = new LoggingImageProxy("document.jpg");
  await loggingProxy.display();
  await loggingProxy.getMetadata();

  console.log("Access log:", loggingProxy.getAccessLog());

  // Smart Proxy
  console.log("\n5. Smart Proxy (Combined behaviors):");
  const smartProxy = new SmartImageProxy("smart_image.jpg", "user");
  await smartProxy.display();
  await smartProxy.getSize();

  const guestSmartProxy = new SmartImageProxy("smart_image.jpg", "guest");
  try {
    await guestSmartProxy.display();
  } catch (error) {
    console.log(`Smart proxy access denied: ${error.message}`);
  }
}

// demonstrateProxy();
```

### Types of Proxies

1. **Virtual Proxy**: Lazy initialization
2. **Protection Proxy**: Access control
3. **Remote Proxy**: Remote object access
4. **Caching Proxy**: Cache results

### When to Use

- Expensive object creation (virtual proxy)
- Access control needed (protection proxy)
- Remote object access (remote proxy)
- Caching expensive operations (caching proxy)

### Pros and Cons

**Pros:**

- Controls access to service object
- Manages service object lifecycle
- Works even if service object isn't ready
- Open/Closed Principle

**Cons:**

- Increases complexity
- Response delay possible

### Real-world Examples

- Java RMI (Remote Method Invocation)
- Hibernate lazy loading
- Spring AOP proxies
- CDN (Content Delivery Network)

### Interview Questions

1. **Q: What are different types of proxies?**
   A: Virtual (lazy loading), Protection (access control), Remote (remote access), Caching (cache results).

2. **Q: How does Proxy differ from Decorator?**
   A: Proxy controls access to object; Decorator adds new behavior to object.

---

## Summary

Structural patterns help organize and compose objects and classes:

- **Adapter**: Makes incompatible interfaces work together
- **Bridge**: Separates abstraction from implementation
- **Composite**: Treats individual and composite objects uniformly
- **Decorator**: Adds behavior dynamically
- **Facade**: Provides simple interface to complex subsystem
- **Flyweight**: Shares objects efficiently to save memory
- **Proxy**: Controls access to another object

Choose based on your specific composition and relationship needs.
