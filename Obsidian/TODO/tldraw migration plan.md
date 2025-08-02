# ReactFlow to tldraw Migration Plan

## Overview
This document outlines the complete migration from ReactFlow to tldraw for the canvas implementation. The migration will eliminate duplicate Rectangle Node/Layer components and provide a unified, more maintainable architecture.
## Current Architecture Issues
### Problems with ReactFlow Implementation
- **Duplicate Components**: RectangleNode vs RectangleLayer requiring duplicate maintenance
- **Complex Layer System**: Separate layer handling within frames creates complexity
- **Limited Extensibility**: ReactFlow constraints on custom interactions
- **Tool Complexity**: Custom event handling for drawing operations
- **Maintenance Overhead**: Any change to rectangle styling needs to be applied to both components
### Current ReactFlow Components to Remove
```
app/components/canvas/
├── CanvasContainer.client.tsx # Main ReactFlow container
├── drawingNodes/
│ ├── FrameNode.tsx # Frame node component
│ ├── RectangleNode.tsx # Rectangle node component
│ ├── TextNode.tsx # Text node component
│ ├── CircleNode.tsx # Circle node component
│ └── layers/
│ ├── LayerComponent.tsx # Layer wrapper component
│ ├── RectangleLayer.tsx # Rectangle layer (DUPLICATE!)
│ ├── TextLayer.tsx # Text layer
│ ├── ResizeHandles.tsx # Custom resize handles
│ └── types.ts # Layer type definitions
├── hooks/
│ ├── useCanvasEventHandlers.ts # ReactFlow event handling
│ ├── useDrawingOperations.ts # Drawing operations
│ ├── useDragAndDrop.ts # Drag and drop logic
│ ├── useLayerInteraction.ts # Layer interaction logic
│ └── useRectangleResize.ts # Rectangle resize logic
├── utils/
│ └── nodeOperations.ts # Node manipulation utilities
└── ToolOptions.tsx # Tool options UI
```
## Migration Benefits with tldraw
### Architectural Improvements
- **Unified Shape System**: Single shape definition works everywhere
- **Built-in Tools**: Comprehensive tool system with extensibility
- **Better Performance**: Optimized canvas rendering
- **Rich Feature Set**: Collaboration, persistence, undo/redo, export built-in
- **Extensible**: Custom shapes, tools, and UI components
- **No Duplicate Components**: One RectangleShape works in all contexts
### tldraw Features We'll Leverage
- Built-in shape system with custom shape support
- Robust tool architecture
- Automatic layer management
- Built-in resize/drag/select interactions
- Export system (SVG/PNG)
- Undo/redo system
- Collaboration ready
## Implementation Plan
### Phase 1: Setup and Dependencies
#### 1.1 Install tldraw Dependencies

```
pnpm add tldraw
pnpm remove @xyflow/react
```
#### 1.2 Update package.json
Remove ReactFlow dependencies:
- `@xyflow/react`
Add tldraw dependencies:
- `tldraw`
### Phase 2: Core Architecture
#### 2.1 Create New tldraw Components
**Files to Create:**
```
app/components/canvas/
├── TldrawCanvas.tsx # Main tldraw container (replaces CanvasContainer.client.tsx)
├── shapes/
│ ├── TextShape.ts # Text shape definition
│ ├── RectangleShape.ts # Rectangle shape definition
│ ├── CircleShape.ts # Circle shape definition
│ ├── FrameShape.ts # Frame shape definition
│ ├── ImageShape.ts # Image shape definition
│ └── index.ts # Shape exports
├── tools/
│ ├── TextTool.ts # Text creation tool
│ ├── RectangleTool.ts # Rectangle creation tool
│ ├── CircleTool.ts # Circle creation tool
│ ├── FrameTool.ts # Frame creation tool
│ └── index.ts # Tool exports
├── ui/
│ ├── TldrawToolOptions.tsx # Tool options UI (replaces ToolOptions.tsx)
│ ├── CustomToolbar.tsx # Custom toolbar
│ └── ShapeStylePanel.tsx # Shape styling panel
└── utils/
├── shapeUtils.ts # Shape utility functions
├── dataConverter.ts # ReactFlow to tldraw data conversion
└── persistence.ts # Data persistence helpers
```
#### 2.2 Shape Type Definitions
**app/lib/types/shapes.ts** (New file)
### Phase 3: Shape Implementation
#### 3.1 Custom ShapeUtil Classes
Each shape will have its own ShapeUtil class that defines:
- Default properties
- Component rendering
- Resize behavior
- Export behavior
- Interaction handling
#### 3.2 Tool Implementation
Custom tools for each shape type that handle:
- Shape creation
- Tool options
- Interaction states
### Phase 4: State Management Migration
#### 4.1 Update Drawing Tools Store
**app/lib/stores/drawingTools.ts** (Update existing):
- Remove ReactFlow-specific logic
- Add tldraw editor integration
- Simplify tool state management
#### 4.2 Remove Layer-Specific State
Since tldraw handles layers automatically, remove:
- Layer selection state
- Layer dragging state
- Layer ordering logic
### Phase 5: Data Migration
#### 5.1 Data Conversion Utilities
**app/components/canvas/utils/dataConverter.ts** (New file)
#### 5.2 Persistence Layer Updates
Update existing persistence to work with tldraw's shape format while maintaining backward compatibility.
### Phase 6: UI Component Migration
#### 6.1 Tool Options Redesign
Create new tool options component that works with tldraw's shape system:
- Shape property editing
- Style controls
- Tool-specific options
#### 6.2 Integration with Existing UI
Ensure new tldraw canvas integrates with:
- Sidebar components
- Chat interface
- Project management
### Phase 7: File Removal
#### 7.1 ReactFlow Components to Remove
**Delete these files after migration:**
```
app/components/canvas/
├── CanvasContainer.client.tsx
├── drawingNodes/
│ ├── FrameNode.tsx
│ ├── RectangleNode.tsx
│ ├── TextNode.tsx
│ ├── CircleNode.tsx
│ └── layers/ (entire directory)
├── hooks/
│ ├── useCanvasEventHandlers.ts
│ ├── useDrawingOperations.ts
│ ├── useDragAndDrop.ts
│ ├── useLayerInteraction.ts
│ └── useRectangleResize.ts
├── utils/
│ └── nodeOperations.ts
└── ToolOptions.tsx
```
#### 7.2 Update Imports
Update all files that import ReactFlow components to use new tldraw components.
## Detailed Implementation Timeline with Checklists

### Phase 1: Environment Setup and Foundation (Days 1-3)
#### Day 1: Dependency Management
- [ ] **1.1** Remove ReactFlow dependency
- [ ] Run `pnpm remove @xyflow/react`
- [ ] Verify removal in package.json
- [ ] Check for any remaining @xyflow imports in codebase
- [ ] Remove any ReactFlow-specific CSS imports
- [ ] **1.2** Install tldraw dependency
- [ ] Run `pnpm add tldraw`
- [ ] Verify installation with `pnpm list tldraw`
- [ ] Check tldraw version compatibility
- [ ] Test basic tldraw import works
- [ ] **1.3** Update TypeScript configuration
- [ ] Add tldraw types to tsconfig.json if needed
- [ ] Verify no TypeScript errors with tldraw import
- [ ] Update any build configurations
#### Day 2: Project Structure Setup
- [ ] **2.1** Create new directory structure
- [ ] Create `app/components/canvas/shapes/` directory
- [ ] Create `app/components/canvas/tools/` directory
- [ ] Create `app/components/canvas/ui/` directory
- [ ] Create `app/components/canvas/utils/` directory
- [ ] **2.2** Create type definitions file
- [ ] Create `app/lib/types/shapes.ts`
- [ ] Define base shape interfaces
- [ ] Export all shape types
- [ ] Add proper TypeScript imports
- [ ] **2.3** Create index files for exports
- [ ] Create `app/components/canvas/shapes/index.ts`
- [ ] Create `app/components/canvas/tools/index.ts`
- [ ] Create `app/components/canvas/ui/index.ts`
- [ ] Create `app/components/canvas/utils/index.ts`

  

#### Day 3: Basic Canvas Setup

  

- [ ] **3.1** Create TldrawCanvas component

- [ ] Create `app/components/canvas/TldrawCanvas.tsx`

- [ ] Import tldraw dependencies

- [ ] Set up basic component structure

- [ ] Add TypeScript interfaces

- [ ] Add basic styling classes

- [ ] **3.2** Test basic tldraw rendering

- [ ] Create minimal tldraw instance

- [ ] Verify canvas renders without errors

- [ ] Test basic pan/zoom functionality

- [ ] Verify tldraw CSS loads correctly

- [ ] **3.3** Create placeholder shape utils array

- [ ] Create empty customShapeUtils array

- [ ] Create empty customTools array

- [ ] Export from shapes/index.ts

- [ ] Import in TldrawCanvas component

  

### Phase 2: Core Shape Implementation (Days 4-8)

  

#### Day 4: Rectangle Shape Implementation

  

- [ ] **4.1** Create RectangleShape type definition

- [ ] Define RectangleShape interface in shapes.ts

- [ ] Add width, height, fill, fillColor, strokeColor props

- [ ] Export RectangleShape type

- [ ] Add to CustomShape union type

- [ ] **4.2** Create RectangleShapeUtil class

- [ ] Create `app/components/canvas/shapes/RectangleShape.ts`

- [ ] Extend BaseBoxShapeUtil

- [ ] Implement getDefaultProps method

- [ ] Add proper TypeScript types

- [ ] **4.3** Implement rectangle component rendering

- [ ] Create component method in RectangleShapeUtil

- [ ] Add proper styling with props

- [ ] Handle fill and stroke colors

- [ ] Test rendering with default props

- [ ] **4.4** Implement rectangle indicator

- [ ] Create indicator method

- [ ] Add selection outline

- [ ] Test selection visual feedback

- [ ] Verify resize handles appear

  

#### Day 5: Text Shape Implementation

  

- [ ] **5.1** Create TextShape type definition

- [ ] Define TextShape interface in shapes.ts

- [ ] Add text, size, color props

- [ ] Export TextShape type

- [ ] Update CustomShape union type

- [ ] **5.2** Create TextShapeUtil class

- [ ] Create `app/components/canvas/shapes/TextShape.ts`

- [ ] Extend BaseBoxShapeUtil

- [ ] Implement getDefaultProps method

- [ ] Add text size mapping

- [ ] **5.3** Implement text component rendering

- [ ] Create component method in TextShapeUtil

- [ ] Add text styling with size and color

- [ ] Handle text editing functionality

- [ ] Test text input and editing

- [ ] **5.4** Implement text indicator and bounds

- [ ] Create indicator method

- [ ] Calculate text bounds properly

- [ ] Test text selection

- [ ] Verify text editing works

  

#### Day 6: Circle Shape Implementation

  

- [ ] **6.1** Create CircleShape type definition

- [ ] Define CircleShape interface in shapes.ts

- [ ] Add width, height, fill, fillColor, strokeColor props

- [ ] Export CircleShape type

- [ ] Update CustomShape union type

- [ ] **6.2** Create CircleShapeUtil class

- [ ] Create `app/components/canvas/shapes/CircleShape.ts`

- [ ] Extend BaseBoxShapeUtil

- [ ] Implement getDefaultProps method

- [ ] Add circle-specific styling

- [ ] **6.3** Implement circle component rendering

- [ ] Create component method with border-radius: 50%

- [ ] Handle fill and stroke colors

- [ ] Test circle rendering

- [ ] Verify aspect ratio maintenance

- [ ] **6.4** Implement circle indicator

- [ ] Create indicator method with circle outline

- [ ] Test selection feedback

- [ ] Verify resize handles work correctly

- [ ] Test aspect ratio during resize

  

#### Day 7: Frame Shape Implementation

  

- [ ] **7.1** Create FrameShape type definition

- [ ] Define FrameShape interface in shapes.ts

- [ ] Add width, height props

- [ ] Export FrameShape type

- [ ] Update CustomShape union type

- [ ] **7.2** Create FrameShapeUtil class

- [ ] Create `app/components/canvas/shapes/FrameShape.ts`

- [ ] Extend BaseBoxShapeUtil

- [ ] Implement getDefaultProps method

- [ ] Add frame-specific behavior

- [ ] **7.3** Implement frame component rendering

- [ ] Create component method with frame styling

- [ ] Add border and background

- [ ] Test frame rendering

- [ ] Verify child shape containment

- [ ] **7.4** Implement frame child shape handling

- [ ] Test dropping shapes into frames

- [ ] Verify child shape positioning

- [ ] Test frame resize with children

- [ ] Verify child shape clipping

  

#### Day 8: Image Shape Implementation

  

- [ ] **8.1** Create ImageShape type definition

- [ ] Define ImageShape interface in shapes.ts

- [ ] Add url, width, height props

- [ ] Export ImageShape type

- [ ] Update CustomShape union type

- [ ] **8.2** Create ImageShapeUtil class

- [ ] Create `app/components/canvas/shapes/ImageShape.ts`

- [ ] Extend BaseBoxShapeUtil

- [ ] Implement getDefaultProps method

- [ ] Add image loading logic

- [ ] **8.3** Implement image component rendering

- [ ] Create component method with img element

- [ ] Handle image loading states

- [ ] Add error handling for broken images

- [ ] Test image display

- [ ] **8.4** Implement image indicator and assets

- [ ] Create indicator method

- [ ] Handle image asset management

- [ ] Test image selection

- [ ] Verify image resize maintains aspect ratio

  

### Phase 3: Custom Tools Implementation (Days 9-12)

  

#### Day 9: Rectangle Tool Implementation

  

- [ ] **9.1** Create RectangleTool class structure

- [ ] Create `app/components/canvas/tools/RectangleTool.ts`

- [ ] Extend StateNode

- [ ] Set up tool ID and initial state

- [ ] Add proper TypeScript types

- [ ] **9.2** Implement rectangle creation logic

- [ ] Add onPointerDown handler

- [ ] Create rectangle shape on click

- [ ] Handle drag-to-create functionality

- [ ] Test rectangle creation

- [ ] **9.3** Implement rectangle tool states

- [ ] Add idle state

- [ ] Add creating state

- [ ] Handle state transitions

- [ ] Test tool state management

- [ ] **9.4** Add rectangle tool to tools array

- [ ] Export RectangleTool from tools/index.ts

- [ ] Add to customTools array

- [ ] Test tool selection

- [ ] Verify tool cursor changes

  

#### Day 10: Text Tool Implementation

  

- [ ] **10.1** Create TextTool class structure

- [ ] Create `app/components/canvas/tools/TextTool.ts`

- [ ] Extend StateNode

- [ ] Set up tool ID and initial state

- [ ] Add text-specific logic

- [ ] **10.2** Implement text creation logic

- [ ] Add onPointerDown handler

- [ ] Create text shape on click

- [ ] Start text editing immediately

- [ ] Test text creation and editing

- [ ] **10.3** Implement text editing states

- [ ] Add idle state

- [ ] Add editing state

- [ ] Handle text input

- [ ] Test text editing flow

- [ ] **10.4** Add text tool to tools array

- [ ] Export TextTool from tools/index.ts

- [ ] Add to customTools array

- [ ] Test text tool selection

- [ ] Verify text editing works

  

#### Day 11: Circle Tool Implementation

  

- [ ] **11.1** Create CircleTool class structure

- [ ] Create `app/components/canvas/tools/CircleTool.ts`

- [ ] Extend StateNode

- [ ] Set up tool ID and initial state

- [ ] Add circle-specific logic

- [ ] **11.2** Implement circle creation logic

- [ ] Add onPointerDown handler

- [ ] Create circle shape on click

- [ ] Handle drag-to-create with aspect ratio

- [ ] Test circle creation

- [ ] **11.3** Implement circle tool states

- [ ] Add idle state

- [ ] Add creating state

- [ ] Handle aspect ratio maintenance

- [ ] Test circle tool behavior

- [ ] **11.4** Add circle tool to tools array

- [ ] Export CircleTool from tools/index.ts

- [ ] Add to customTools array

- [ ] Test circle tool selection

- [ ] Verify circle creation works

  

#### Day 12: Frame Tool Implementation

  

- [ ] **12.1** Create FrameTool class structure

- [ ] Create `app/components/canvas/tools/FrameTool.ts`

- [ ] Extend StateNode

- [ ] Set up tool ID and initial state

- [ ] Add frame-specific logic

- [ ] **12.2** Implement frame creation logic

- [ ] Add onPointerDown handler

- [ ] Create frame shape on click

- [ ] Handle drag-to-create functionality

- [ ] Test frame creation

- [ ] **12.3** Implement frame child handling

- [ ] Add drop zone logic

- [ ] Handle shape-to-frame conversion

- [ ] Test dropping shapes into frames

- [ ] Verify frame child management

- [ ] **12.4** Add frame tool to tools array

- [ ] Export FrameTool from tools/index.ts

- [ ] Add to customTools array

- [ ] Test frame tool selection

- [ ] Verify frame functionality works

  

### Phase 4: UI and State Management Integration (Days 13-16)

  

#### Day 13: Tool Options UI Implementation

  

- [ ] **13.1** Create TldrawToolOptions component

- [ ] Create `app/components/canvas/ui/TldrawToolOptions.tsx`

- [ ] Set up component structure

- [ ] Add TypeScript interfaces

- [ ] Import required dependencies

- [ ] **13.2** Implement shape property controls

- [ ] Add fill color picker

- [ ] Add stroke color picker

- [ ] Add text size controls

- [ ] Test property updates

- [ ] **13.3** Implement tool-specific options

- [ ] Show relevant options based on selected tool

- [ ] Handle tool option changes

- [ ] Update shape properties in real-time

- [ ] Test tool option functionality

- [ ] **13.4** Integrate with existing UI

- [ ] Position tool options correctly

- [ ] Match existing design system

- [ ] Test responsive behavior

- [ ] Verify accessibility

  

#### Day 14: State Management Migration

  

- [ ] **14.1** Update drawingTools store

- [ ] Remove ReactFlow-specific logic

- [ ] Add tldraw editor integration

- [ ] Simplify tool state management

- [ ] Test store updates

- [ ] **14.2** Remove layer management state

- [ ] Remove layer selection state

- [ ] Remove layer dragging state

- [ ] Remove layer ordering logic

- [ ] Clean up unused state

- [ ] **14.3** Add tldraw editor state

- [ ] Add editor instance storage

- [ ] Add shape selection handling

- [ ] Add tool change handling

- [ ] Test state synchronization

- [ ] **14.4** Update workbench store integration

- [ ] Update selected node handling

- [ ] Adapt to tldraw shape selection

- [ ] Test cross-store communication

- [ ] Verify data persistence

  

#### Day 15: Data Migration Implementation

  

- [ ] **15.1** Complete dataConverter utility

- [ ] Implement all shape type conversions

- [ ] Handle edge cases and validation

- [ ] Add error handling

- [ ] Test conversion accuracy

- [ ] **15.2** Implement data loading

- [ ] Load existing ReactFlow data

- [ ] Convert to tldraw format

- [ ] Initialize tldraw with converted data

- [ ] Test data loading process

- [ ] **15.3** Implement data saving

- [ ] Extract tldraw shape data

- [ ] Convert to storage format

- [ ] Save to existing persistence layer

- [ ] Test data saving process

- [ ] **15.4** Add backward compatibility

- [ ] Handle mixed data formats

- [ ] Provide fallback mechanisms

- [ ] Test migration scenarios

- [ ] Verify data integrity

  

#### Day 16: Component Integration

  

- [ ] **16.1** Update route components

- [ ] Replace CanvasContainer with TldrawCanvas

- [ ] Update component imports

- [ ] Pass required props

- [ ] Test component mounting

- [ ] **16.2** Update event handling

- [ ] Replace ReactFlow event handlers

- [ ] Use tldraw editor API

- [ ] Handle selection changes

- [ ] Test user interactions

- [ ] **16.3** Update toolbar integration

- [ ] Connect tool selection to tldraw

- [ ] Update tool icons and labels

- [ ] Test tool switching

- [ ] Verify tool state synchronization

- [ ] **16.4** Test full integration

- [ ] Test complete user workflow

- [ ] Verify all features work

- [ ] Check for any regressions

- [ ] Test performance

  

### Phase 5: Testing and Validation (Days 17-20)

  

#### Day 17: Unit Testing

  

- [ ] **17.1** Test shape utilities

- [ ] Test RectangleShapeUtil

- [ ] Test TextShapeUtil

- [ ] Test CircleShapeUtil

- [ ] Test FrameShapeUtil

- [ ] Test ImageShapeUtil

- [ ] **17.2** Test custom tools

- [ ] Test RectangleTool

- [ ] Test TextTool

- [ ] Test CircleTool

- [ ] Test FrameTool

- [ ] **17.3** Test data conversion

- [ ] Test ReactFlow to tldraw conversion

- [ ] Test tldraw to ReactFlow conversion

- [ ] Test edge cases

- [ ] Test error handling

- [ ] **17.4** Test state management

- [ ] Test drawingTools store

- [ ] Test editor integration

- [ ] Test tool selection

- [ ] Test shape selection

  

#### Day 18: Integration Testing

  

- [ ] **18.1** Test canvas functionality

- [ ] Test shape creation

- [ ] Test shape editing

- [ ] Test shape deletion

- [ ] Test shape selection

- [ ] **18.2** Test tool switching

- [ ] Test tool selection

- [ ] Test tool options

- [ ] Test tool state persistence

- [ ] Test tool cursor changes

- [ ] **18.3** Test data persistence

- [ ] Test project saving

- [ ] Test project loading

- [ ] Test data migration

- [ ] Test backward compatibility

- [ ] **18.4** Test UI integration

- [ ] Test tool options UI

- [ ] Test toolbar integration

- [ ] Test responsive behavior

- [ ] Test accessibility

  

#### Day 19: Performance Testing

  

- [ ] **19.1** Measure rendering performance

- [ ] Test canvas rendering speed

- [ ] Test shape creation performance

- [ ] Test large canvas performance

- [ ] Compare with ReactFlow baseline

- [ ] **19.2** Measure memory usage

- [ ] Test memory consumption

- [ ] Test memory leaks

- [ ] Test garbage collection

- [ ] Compare with ReactFlow baseline

- [ ] **19.3** Measure bundle size

- [ ] Test JavaScript bundle size

- [ ] Test CSS bundle size

- [ ] Compare with ReactFlow baseline

- [ ] Optimize if necessary

- [ ] **19.4** Test user experience

- [ ] Test interaction responsiveness

- [ ] Test smooth animations

- [ ] Test loading times

- [ ] Gather user feedback

  

#### Day 20: Feature Parity Validation

  

- [ ] **20.1** Validate shape functionality

- [ ] Verify all shapes work correctly

- [ ] Verify shape properties

- [ ] Verify shape interactions

- [ ] Verify shape styling

- [ ] **20.2** Validate tool functionality

- [ ] Verify all tools work correctly

- [ ] Verify tool options

- [ ] Verify tool states

- [ ] Verify tool switching

- [ ] **20.3** Validate data handling

- [ ] Verify data loading

- [ ] Verify data saving

- [ ] Verify data migration

- [ ] Verify data integrity

- [ ] **20.4** Validate UI integration

- [ ] Verify UI components work

- [ ] Verify styling consistency

- [ ] Verify responsive behavior

- [ ] Verify accessibility compliance

  

### Phase 6: Cleanup and Documentation (Days 21-22)

  

#### Day 21: File Removal and Cleanup

  

- [ ] **21.1** Remove ReactFlow components (in order)

- [ ] Remove `app/components/canvas/drawingNodes/layers/` directory

- [ ] Remove `app/components/canvas/drawingNodes/RectangleNode.tsx`

- [ ] Remove `app/components/canvas/drawingNodes/TextNode.tsx`

- [ ] Remove `app/components/canvas/drawingNodes/CircleNode.tsx`

- [ ] Remove `app/components/canvas/drawingNodes/FrameNode.tsx`

- [ ] **21.2** Remove ReactFlow hooks

- [ ] Remove `app/components/canvas/hooks/useLayerInteraction.ts`

- [ ] Remove `app/components/canvas/hooks/useRectangleResize.ts`

- [ ] Remove `app/components/canvas/hooks/useDragAndDrop.ts`

- [ ] Remove `app/components/canvas/hooks/useDrawingOperations.ts`

- [ ] Remove `app/components/canvas/hooks/useCanvasEventHandlers.ts`

- [ ] **21.3** Remove ReactFlow utilities

- [ ] Remove `app/components/canvas/utils/nodeOperations.ts`

- [ ] Remove `app/components/canvas/ToolOptions.tsx`

- [ ] Remove `app/components/canvas/CanvasContainer.client.tsx`

- [ ] **21.4** Update imports and references

- [ ] Find all imports of removed files

- [ ] Update to use new tldraw components

- [ ] Remove unused imports

- [ ] Test for any broken imports

  

#### Day 22: Final Testing and Documentation

  

- [ ] **22.1** Final integration testing

- [ ] Test complete application

- [ ] Verify no regressions

- [ ] Test all user workflows

- [ ] Verify performance

- [ ] **22.2** Update documentation

- [ ] Update component documentation

- [ ] Update API documentation

- [ ] Update migration notes

- [ ] Update troubleshooting guide

- [ ] **22.3** Clean up dependencies

- [ ] Verify no ReactFlow dependencies remain

- [ ] Clean up package.json

- [ ] Update lock files

- [ ] Test clean installation

- [ ] **22.4** Final validation

- [ ] Run full test suite

- [ ] Verify build process

- [ ] Test deployment

- [ ] Sign off on migration

  

## Risk Mitigation

  

### Backup Strategy

  

- Create feature branch for migration

- Keep ReactFlow implementation until tldraw is fully tested

- Implement data export/import for rollback capability

  

### Testing Strategy

  

- Unit tests for each shape and tool

- Integration tests for data persistence

- User acceptance testing for feature parity

- Performance testing

  

### Rollback Plan

  

- Maintain ability to convert tldraw data back to ReactFlow format

- Keep ReactFlow dependencies available until migration is complete

- Implement feature flags for gradual rollout

  

## Success Criteria

  

### Functional Requirements

  

- [ ] All existing shapes work correctly

- [ ] Tool options function properly

- [ ] Data persistence maintains compatibility

- [ ] Performance is equal or better than ReactFlow

- [ ] No duplicate component maintenance needed

  

### Technical Requirements

  

- [ ] Clean, maintainable code architecture

- [ ] Proper TypeScript types

- [ ] Comprehensive test coverage

- [ ] Documentation updated

- [ ] No ReactFlow dependencies remaining

  

## Post-Migration Benefits

  

### Immediate Benefits

  

- Eliminated duplicate Rectangle Node/Layer components

- Simplified codebase architecture

- Better performance and user experience

- Built-in features (undo/redo, export, etc.)

  

### Future Opportunities

  

- Real-time collaboration features

- Advanced export options

- Better accessibility

- Mobile support improvements

- Plugin system for extensions

  

## Detailed Implementation Steps

  

### Step-by-Step Migration Process

  

#### Step 1: Environment Setup

  

```bash

# Remove ReactFlow

pnpm remove @xyflow/react

  

# Install tldraw

pnpm add tldraw

  

# Verify installation

pnpm list tldraw

```

  

#### Step 2: Create Core tldraw Structure

  

**Create app/components/canvas/TldrawCanvas.tsx:**

  

```typescript

import { Tldraw, TldrawEditor, TldrawEditorProps } from 'tldraw'

import 'tldraw/tldraw.css'

import { customShapeUtils } from './shapes'

import { customTools } from './tools'

  

interface TldrawCanvasProps {

onMount?: (editor: any) => void

onSelectionChange?: (selectedShapes: any[]) => void

}

  

export function TldrawCanvas({ onMount, onSelectionChange }: TldrawCanvasProps) {

const handleMount = (editor: any) => {

// Initialize custom behavior

onMount?.(editor)

}

  

return (

<div className="w-full h-full">

<Tldraw

shapeUtils={customShapeUtils}

tools={customTools}

onMount={handleMount}

persistenceKey="fiddle-canvas"

/>

</div>

)

}

```

  

#### Step 3: Shape Utilities Implementation

  

**Create app/components/canvas/shapes/RectangleShape.ts:**

  

```typescript

import { BaseBoxShapeUtil, TLBaseShape } from 'tldraw'

  

export type RectangleShape = TLBaseShape<'rectangle', {

width: number

height: number

fill: boolean

fillColor: string

strokeColor: string

}>

  

export class RectangleShapeUtil extends BaseBoxShapeUtil<RectangleShape> {

static override type = 'rectangle' as const

  

getDefaultProps(): RectangleShape['props'] {

return {

width: 200,

height: 200,

fill: false,

fillColor: '#FFFFFF',

strokeColor: '#000000'

}

}

  

component(shape: RectangleShape) {

return (

<div

style={{

width: shape.props.width,

height: shape.props.height,

backgroundColor: shape.props.fill ? shape.props.fillColor : 'transparent',

border: `2px solid ${shape.props.strokeColor}`,

borderRadius: '4px'

}}

/>

)

}

  

indicator(shape: RectangleShape) {

return (

<rect

width={shape.props.width}

height={shape.props.height}

fill="none"

stroke="var(--color-selection-stroke)"

strokeWidth="1"

/>

)

}

}

```

  

#### Step 4: Tool Implementation

  

**Create app/components/canvas/tools/RectangleTool.ts:**

  

```typescript

import { StateNode, TLEventInfo } from 'tldraw';

  

export class RectangleTool extends StateNode {

static override id = 'rectangle';

static override initial = 'idle';

  

override onEnter = () => {

this.editor.setCursor({ type: 'cross', rotation: 0 });

};

  

override onPointerDown = (info: TLEventInfo) => {

const { currentPagePoint } = info;

  

this.editor.createShape({

id: this.editor.createShapeId(),

type: 'rectangle',

x: currentPagePoint.x,

y: currentPagePoint.y,

props: {

width: 100,

height: 100,

fill: false,

fillColor: '#FFFFFF',

strokeColor: '#000000',

},

});

};

}

```

  

#### Step 5: Data Migration Utilities

  

**Create app/components/canvas/utils/dataConverter.ts:**

  

```typescript

import { TLShape } from 'tldraw';

  

interface ReactFlowNode {

id: string;

type: string;

position: { x: number; y: number };

data: any;

}

  

export function convertReactFlowNodesToTldrawShapes(nodes: ReactFlowNode[]): TLShape[] {

return nodes

.map((node) => {

const baseShape = {

id: `shape:${node.id}`,

typeName: 'shape' as const,

x: node.position.x,

y: node.position.y,

rotation: 0,

index: 'a1' as const,

parentId: 'page:page' as const,

isLocked: false,

opacity: 1,

meta: {},

};

  

switch (node.type) {

case 'rectangleNode':

return {

...baseShape,

type: 'rectangle',

props: {

width: node.data.width || 200,

height: node.data.height || 200,

fill: node.data.fill || false,

fillColor: node.data.fillColor || '#FFFFFF',

strokeColor: node.data.strokeColor || '#000000',

},

};

  

case 'textNode':

return {

...baseShape,

type: 'text',

props: {

text: node.data.text || 'Text',

size: node.data.size || 'medium',

color: node.data.color || '#000000',

},

};

  

case 'circleNode':

return {

...baseShape,

type: 'circle',

props: {

width: node.data.width || 200,

height: node.data.height || 200,

fill: node.data.fill || false,

fillColor: node.data.fillColor || '#FFFFFF',

strokeColor: node.data.strokeColor || '#000000',

},

};

  

default:

return null;

}

})

.filter(Boolean) as TLShape[];

}

  

export function convertTldrawShapesToReactFlowNodes(shapes: TLShape[]): ReactFlowNode[] {

return shapes.map((shape) => ({

id: shape.id.replace('shape:', ''),

type: `${shape.type}Node`,

position: { x: shape.x, y: shape.y },

data: shape.props,

}));

}

```

  

#### Step 6: State Management Updates

  

**Update app/lib/stores/drawingTools.ts:**

  

```typescript

// Remove ReactFlow-specific imports and logic

// Add tldraw editor integration

  

import { atom, map } from 'nanostores';

  

export type DrawingTool = 'select' | 'text' | 'rectangle' | 'circle' | 'frame';

  

export const drawingToolsStore = {

selectedTool: atom<DrawingTool>('select'),

editor: atom<any>(null), // tldraw editor instance

  

setSelectedTool(tool: DrawingTool) {

this.selectedTool.set(tool);

const editor = this.editor.get();

if (editor) {

editor.setCurrentTool(tool);

}

},

  

setEditor(editor: any) {

this.editor.set(editor);

},

  

// Remove drawing state management (tldraw handles this)

// Remove layer management (tldraw handles this)

// Simplify to just tool selection and editor reference

};

```

  

#### Step 7: Component Integration

  

**Update route file to use TldrawCanvas:**

  

```typescript

// Replace CanvasContainer import

import { TldrawCanvas } from '~/components/canvas/TldrawCanvas'

  

// In component:

<TldrawCanvas

onMount={(editor) => {

drawingToolsStore.setEditor(editor)

// Initialize any custom behavior

}}

onSelectionChange={(shapes) => {

// Handle selection changes

}}

/>

```

  

#### Step 8: File Removal Checklist

  

**Files to Delete (in order):**

  

1. `app/components/canvas/drawingNodes/layers/` (entire directory)

2. `app/components/canvas/drawingNodes/RectangleNode.tsx`

3. `app/components/canvas/drawingNodes/TextNode.tsx`

4. `app/components/canvas/drawingNodes/CircleNode.tsx`

5. `app/components/canvas/drawingNodes/FrameNode.tsx`

6. `app/components/canvas/hooks/useLayerInteraction.ts`

7. `app/components/canvas/hooks/useRectangleResize.ts`

8. `app/components/canvas/hooks/useDragAndDrop.ts`

9. `app/components/canvas/hooks/useDrawingOperations.ts`

10. `app/components/canvas/hooks/useCanvasEventHandlers.ts`

11. `app/components/canvas/utils/nodeOperations.ts`

12. `app/components/canvas/ToolOptions.tsx`

13. `app/components/canvas/CanvasContainer.client.tsx`

  

**Import Updates Required:**

  

- Update all files importing from deleted components

- Replace ReactFlow hooks with tldraw editor API

- Update type imports

  

#### Step 9: Testing Strategy

  

**Unit Tests:**

  

```typescript

// Test shape creation

describe('RectangleShape', () => {

it('should create with default props', () => {

const shape = createRectangleShape();

expect(shape.props.width).toBe(200);

expect(shape.props.height).toBe(200);

});

});

  

// Test data conversion

describe('dataConverter', () => {

it('should convert ReactFlow nodes to tldraw shapes', () => {

const nodes = [

/* ReactFlow nodes */

];

const shapes = convertReactFlowNodesToTldrawShapes(nodes);

expect(shapes).toHaveLength(nodes.length);

});

});

```

  

**Integration Tests:**

  

- Test canvas mounting and editor initialization

- Test shape creation and manipulation

- Test data persistence

- Test tool switching

  

#### Step 10: Performance Validation

  

**Metrics to Track:**

  

- Canvas rendering performance

- Shape creation/manipulation speed

- Memory usage

- Bundle size impact

  

**Benchmarking:**

  

- Compare ReactFlow vs tldraw performance

- Measure improvement in maintenance overhead

- Validate user experience improvements

  

## Conclusion

  

This migration will solve the current architectural issues and provide a robust foundation for future development. The unified shape system in tldraw eliminates the need for duplicate components and provides a much cleaner, more maintainable codebase.

  

The detailed implementation steps above provide a clear path forward, ensuring minimal disruption while achieving significant architectural improvements.