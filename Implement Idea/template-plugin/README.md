# Template Plugin Structure

This template follows the Detection Studio folder structure for plugins.

## Folder Structure

### Basic Plugin Structure
```
template-plugin/
├── template-layer/
│   └── TemplateLayer.js              # Map layer plugin
├── template-controls-accordion/
│   └── TemplateControlsAccordion.js  # Settings panel accordion
├── template-service/
│   └── TemplateService.js            # API service (goes in services/)
└── README.md
```

### Extended Plugin Structure (with CSS and Viewer)
```
template-plugin/
├── template-layer/
│   └── TemplateLayer.js              # Map layer plugin
├── template-controls-accordion/
│   └── TemplateControlsAccordion.js  # Settings panel accordion
├── template-service/
│   └── TemplateService.js            # API service (goes in services/)
├── template-viewer/                   # Optional: Modal/embedded viewer component
│   └── TemplateViewer.js
├── template-plugin.css                # Optional: Custom styles
└── README.md
```

## Where Files Go in the App

When creating a real plugin, place files in these locations:

```
apps/frontend/src/
├── plugins/
│   ├── your-layer/
│   │   └── YourLayer.js
│   └── your-controls-accordion/
│       └── YourControlsAccordion.js
└── services/
    └── YourService.js
```

## File Responsibilities

| File | Location | Purpose |
|------|----------|---------|
| `TemplateLayer.js` | `plugins/template-layer/` | OpenLayers layer, rendering, visibility |
| `TemplateControlsAccordion.js` | `plugins/template-controls-accordion/` | UI controls in Settings Panel |
| `TemplateService.js` | `services/` | API calls, caching, data transform |
| `TemplateViewer.js` (optional) | `plugins/template-viewer/` | Modal or embedded viewer component |
| `template-plugin.css` (optional) | Plugin root | Custom styles for UI components |

## How to Create a New Plugin

### 1. Create the Layer

```bash
mkdir apps/frontend/src/plugins/my-layer
```

Copy `TemplateLayer.js` and rename:
- File: `MyLayer.js`
- Class: `MyLayer`
- Events: `my:toggle`, `my:opacity`, `myControls:show/hide`

### 2. Create the Accordion (Optional)

```bash
mkdir apps/frontend/src/plugins/my-controls-accordion
```

Copy `TemplateControlsAccordion.js` and rename:
- File: `MyControlsAccordion.js`
- Class: `MyControlsAccordion`
- Events: `myControls:show`, `myControls:hide`

### 3. Create the Service

```bash
# Service goes in services folder
cp TemplateService.js apps/frontend/src/services/MyService.js
```

Update:
- Class: `MyService`
- API URL: `this.baseUrl = 'http://your-api.com/api'`

### 4. Create the Viewer (Optional)

If you need a modal or embedded viewer component (like ROI results viewer):

```bash
mkdir apps/frontend/src/plugins/my-viewer
```

Create `MyViewer.js`:
- Extends `Plugin` class
- Creates modal/embedded UI component
- Handles data display and interaction
- Example: ROI results viewer, thumbnail viewer

### 5. Create CSS File (Optional)

If you have custom styles for tree components, complex UI, etc.:

```bash
# Create CSS file in your plugin folder
touch my-plugin.css
```

CSS typically includes:
- Tree/list styles (`.tree-node`, `.tree-list`)
- Modal/dialog styles
- Custom control styles
- Animations and transitions

Add to HTML:
```html
<link rel="stylesheet" href="css/my-plugin.css">
```

### 6. Register in App.js

```javascript
// In App.js plugins array
import { MyLayer } from './plugins/my-layer/MyLayer.js';
import { MyControlsAccordion } from './plugins/my-controls-accordion/MyControlsAccordion.js';

this.plugins = [
    // ... existing plugins
    new MyLayer(this),
    new MyControlsAccordion(this)
];
```

### 7. For Bitbucket Loading (Optional)

Register in `PluginLoader.js`:

**Single-file plugin:**
```javascript
this.registry = {
    'my-plugin': {
        name: 'My Plugin',
        url: 'https://bitbucket.org/repo/raw/master/MyPlugin/MyLayer.js',
        description: 'Description here',
        className: 'MyLayer'
    }
};
```

**Multi-component plugin (layer + accordion + service):**
```javascript
this.registry = {
    'my-plugin': {
        name: 'My Plugin',
        description: 'Description here',
        components: {
            service: {
                url: 'https://bitbucket.org/.../my-service/MyService.js',
                className: 'MyService',
                exportName: 'myService'
            },
            accordion: {
                url: 'https://bitbucket.org/.../my-controls-accordion/MyControlsAccordion.js',
                className: 'MyControlsAccordion'
            },
            layer: {
                url: 'https://bitbucket.org/.../my-layer/MyLayer.js',
                className: 'MyLayer'
            }
        }
    }
};
```

**With viewer component (like ROI plugin):**
```javascript
this.registry = {
    'my-plugin': {
        name: 'My Plugin',
        description: 'Description here',
        components: {
            service: {
                url: 'https://bitbucket.org/.../my-service/MyService.js',
                className: 'MyService',
                exportName: 'myService'
            },
            viewer: {
                url: 'https://bitbucket.org/.../my-viewer/MyViewer.js',
                className: 'MyViewer',
                exportName: 'MyViewer'
            },
            accordion: {
                url: 'https://bitbucket.org/.../my-controls-accordion/MyControlsAccordion.js',
                className: 'MyControlsAccordion'
            },
            layer: {
                url: 'https://bitbucket.org/.../my-layer/MyLayer.js',
                className: 'MyLayer'
            }
        }
    }
};
```

## Component Types

### When to Use Each Component

| Component | Required? | Use Case | Example |
|-----------|-----------|----------|---------|
| **Layer** | Yes | Main plugin component, renders on OpenLayers map | Detection boxes, heatmap overlay |
| **Accordion** | Optional | Settings/controls in Settings Panel | Opacity slider, algorithm selector |
| **Service** | Optional | API calls, data fetching, caching | Fetch detections, process data |
| **Viewer** | Optional | Modal or embedded display component | Results viewer, thumbnail gallery |
| **CSS** | Optional | Custom styles for complex UI | Tree styles, modal styles |

### Component Loading Order

PluginLoader loads components in this order:
1. **Service** (if exists) - Other components may depend on it
2. **Viewer** (if exists) - Accordion may need to instantiate it
3. **Accordion** (if exists) - Should be ready before layer shows it
4. **Layer** - Main component loaded last

### Viewer Component Pattern

A viewer is a class (not an instance) that other components can instantiate:

```javascript
// In your-viewer/YourViewer.js
export class YourViewer extends Plugin {
    constructor(app, options = {}) {
        super(app, options);
        // Viewer-specific initialization
    }

    render() {
        // Create modal or embedded UI
        const el = document.createElement('div');
        el.className = 'your-viewer-modal';
        // ... build UI
        return el;
    }

    show(data) {
        // Display viewer with data
    }

    hide() {
        // Hide viewer
    }
}
```

The accordion or layer can then instantiate the viewer:

```javascript
// In your accordion
const ViewerClass = window.__pluginDeps.YourViewer;
this.viewerInstance = new ViewerClass(this.app);
this.viewerInstance.mount();
```

## Event Reference

### Layer Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `layers:add` | Emit | Add to Layers panel |
| `layers:remove` | Emit | Remove from Layers panel |
| `{id}:toggle` | Listen | Layer visibility toggle |
| `task:changed` | Listen | Reload on task change |

### Accordion Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `{name}Controls:show` | Listen | Show accordion |
| `{name}Controls:hide` | Listen | Hide accordion |
| `{name}:opacity` | Emit | Opacity changed |
| `{name}:refresh` | Emit | Refresh button clicked |

## Naming Conventions

| Item | Convention | Example |
|------|------------|---------|
| Folder | kebab-case | `my-layer/` |
| File | PascalCase | `MyLayer.js` |
| Class | PascalCase | `MyLayer` |
| Event ID | kebab-case | `my-layer:toggle` |
| DOM ID | camelCase | `myLayerOpacity` |

## Available Dependencies

When plugins are loaded via PluginLoader (from Bitbucket), these dependencies are automatically injected:

### Core Dependencies

| Dependency | Description |
|------------|-------------|
| `stateManager` | Global state management |
| `eventBus` | Event pub/sub system |
| `Plugin` | Base plugin class to extend |

### Services

| Service | Description |
|---------|-------------|
| `heatmapService` | Heatmap tile generation |
| `iiifService` | IIIF image server communication |

### Accessing IIIF Image Info

The `iiifService` provides access to image metadata from the IIIF server:

```javascript
// Get the full IIIF info object
const iiifInfo = iiifService.iiifInfo;

// Get thumbnail size (smallest available size)
const thumbnailSize = iiifInfo?.sizes?.[0];
// Returns: { width: 1136, height: 1348 }

// Get full image dimensions
const [width, height] = iiifService.getImageSize();

// Get tile size
const tileSize = iiifService.getTileSize();

// Get scale factors for zoom levels
const scaleFactors = iiifService.getScaleFactors();

// Listen for IIIF data load event
eventBus.on('iiif:loaded', (info) => {
    const thumbnailSize = info.sizes[0];
    console.log('Thumbnail size:', thumbnailSize.width, 'x', thumbnailSize.height);
});
```

### IIIF Info Structure

```javascript
{
    width: 72754,           // Full image width
    height: 86284,          // Full image height
    sizes: [
        { width: 1136, height: 1348 },   // Thumbnail (smallest)
        { width: 2273, height: 2696 },   // Medium
        { width: 4547, height: 5392 }    // Large
    ],
    tiles: [
        { width: 2048, height: 2048, scaleFactors: [1, 2, 4, 8, 16, 32, 64] }
    ]
}
```

### Accessing Parent Window Data

Data sent from the parent window via postMessage is stored in stateManager:

```javascript
// Get project ID (also in sessionStorage as 'ds-projectId')
const projectId = stateManager.get('projectId');

// Get thumbnail/section data
const thumbnailData = stateManager.get('thumbnailData');
// Returns: [{sectionNo: 1, biosampleId: 222}, ...]

// Listen for thumbnail data updates
eventBus.on('thumbnail:dataUpdated', ({ projectId, data }) => {
    console.log('Project:', projectId);
    console.log('Sections:', data);
