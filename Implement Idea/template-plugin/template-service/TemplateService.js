// TemplateControlsAccordion.js - Settings panel accordion controls
// Location: plugins/template-controls-accordion/TemplateControlsAccordion.js

import { Plugin } from '../../core/Plugin.js';
import { stateManager } from '../../core/StateManager.js';
import { eventBus } from '../../core/EventBus.js';

export class TemplateControlsAccordion extends Plugin {
    constructor(app, options = {}) {
        super(app, options);
        this.isExpanded = true;
        this.currentOpacity = 0.7;
    }

    render() {
        const el = document.createElement('div');
        el.className = 'accordion-section';
        el.id = 'templateControlsAccordion';
        el.setAttribute('data-section', 'template-controls');

        el.innerHTML = `
            <div class="accordion-header">
                <span class="accordion-title">Template Controls</span>
                <span class="accordion-chevron"></span>
            </div>
            <div class="accordion-content">
                <div class="template-accordion-content">
                    <!-- Opacity Control -->
                    <div class="opacity-slider-container">
                        <label for="templateOpacitySlider">
                            Opacity: <span class="opacity-value" id="templateOpacityValue">${Math.round(this.currentOpacity * 100)}%</span>
                        </label>
                        <input type="range"
                               id="templateOpacitySlider"
                               class="opacity-slider"
                               min="0"
                               max="100"
                               value="${Math.round(this.currentOpacity * 100)}">
                    </div>

                    <!-- Style Selector -->
                    <div class="control-group" style="margin-top: 12px;">
                        <label style="font-size: 12px; color: var(--text-primary); margin-bottom: 8px; display: block;">
                            Display Style:
                        </label>
                        <div class="style-buttons" id="templateStyleButtons" style="display: flex; gap: 5px; flex-wrap: wrap;">
                            <button class="tile-size-btn active" data-style="default">Default</button>
                            <button class="tile-size-btn" data-style="highlight">Highlight</button>
                            <button class="tile-size-btn" data-style="minimal">Minimal</button>
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="control-group" style="margin-top: 15px;">
                        <button id="templateRefreshBtn" class="btn" style="width: 100%;">
                            Refresh Data
                        </button>
                    </div>

                    <!-- Status -->
                    <div style="margin-top: 8px; font-size: 11px; color: var(--text-muted);">
                        <span id="templateStatus">Ready</span>
                    </div>
                </div>
            </div>
        `;

        return el;
    }

    mount(container) {
        // Mount into dynamic accordions container (after Layers and RGB Settings)
        const dynamicContainer = document.getElementById('dynamicAccordionsContainer');

        if (dynamicContainer) {
            this.element = this.render();
            dynamicContainer.appendChild(this.element);
            this.init();
            this.bindEvents();
            console.log('TemplateControlsAccordion: Mounted');
        } else {
            console.warn('TemplateControlsAccordion: Container not found');
        }
    }

    init() {
        // Hidden by default - shown when template layer is loaded
        if (this.element) {
            this.element.style.display = 'none';
        }

        // Set expanded state
        if (this.isExpanded) {
            this.element?.classList.add('expanded');
        }
    }

    show() {
        if (this.element) {
            this.element.style.display = 'block';
            console.log('TemplateControlsAccordion: Shown');
        }
    }

    hide() {
        if (this.element) {
            this.element.style.display = 'none';
            console.log('TemplateControlsAccordion: Hidden');
        }
    }

    setStatus(message) {
        const statusEl = this.$('#templateStatus');
        if (statusEl) {
            statusEl.textContent = message;
        }
    }

    updateStyleButtons(activeStyle) {
        const buttons = this.$$('#templateStyleButtons .tile-size-btn');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.style === activeStyle);
        });
    }

    toggleSection() {
        this.isExpanded = !this.isExpanded;
        this.element?.classList.toggle('expanded', this.isExpanded);
    }

    bindEvents() {
        // Accordion header toggle
        this.$('.accordion-header')?.addEventListener('click', () => {
            this.toggleSection();
        });

        // Opacity slider
        this.$('#templateOpacitySlider')?.addEventListener('input', (e) => {
            const opacity = parseInt(e.target.value) / 100;
            this.currentOpacity = opacity;
            this.$('#templateOpacityValue').textContent = `${e.target.value}%`;
            eventBus.emit('template:opacity', opacity);
        });

        // Style buttons
        this.$$('#templateStyleButtons .tile-size-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const style = btn.dataset.style;
                this.updateStyleButtons(style);
                eventBus.emit('template:styleChanged', style);
            });
        });

        // Refresh button
        this.$('#templateRefreshBtn')?.addEventListener('click', () => {
            this.setStatus('Refreshing...');
            eventBus.emit('template:refresh');
            setTimeout(() => this.setStatus('Ready'), 1000);
        });

        // Show/hide when layer is loaded/unloaded
        this.on('templateControls:show', () => this.show());
        this.on('templateControls:hide', () => this.hide());
    }

    unmount() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        super.unmount();
    }
}

export default TemplateControlsAccordion;
sriram@qd3:/home/projects/plugins/signature_search_plugin/template-plugin$ cat template-layer/TemplateLayer.js
// TemplateLayer.js - Map layer plugin
// Location: plugins/template-layer/TemplateLayer.js

import { Plugin } from '../../core/Plugin.js';
import { stateManager } from '../../core/StateManager.js';
import { eventBus } from '../../core/EventBus.js';
import { templateService } from '../../services/TemplateService.js';

export class TemplateLayer extends Plugin {
    constructor(app, options = {}) {
        super(app, options);
        this.layer = null;
        this.source = null;
        this.isVisible = true;
    }

    async init() {
        console.log('TemplateLayer: Initializing...');

        // Create the OpenLayers layer
        this.createLayer();

        // Load initial data
        await this.loadData();

        // Register in Layers panel (Settings Panel)
        eventBus.emit('layers:add', {
            id: 'template',                   // Unique layer ID (used for toggle events)
            name: 'Template Layer',           // Display name in Layers panel
            active: true,                     // Initial checked state
            pluginId: this.pluginId,          // Plugin ID for unloading
            title: 'Template layer overlay'   // Tooltip text
        });

        // Show the controls accordion
        eventBus.emit('templateControls:show');
    }

    createLayer() {
        const map = stateManager.get('map');
        const extent = stateManager.get('extent');

        if (!map) {
            console.warn('TemplateLayer: Map not available');
            return;
        }

        // Create vector source for features
        this.source = new ol.source.Vector();

        // Create vector layer with custom styling
        this.layer = new ol.layer.Vector({
            source: this.source,
            style: (feature) => this.getFeatureStyle(feature),
            zIndex: 100  // Above base map
        });

        // Add layer to map
        map.addLayer(this.layer);
        console.log('TemplateLayer: Layer added to map');
    }

    getFeatureStyle(feature) {
        const type = feature.get('type') || 'default';

        const styles = {
            'default': new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: 'rgba(255, 100, 50, 0.8)',
                    width: 2
                }),
                fill: new ol.style.Fill({
                    color: 'rgba(255, 100, 50, 0.2)'
                })
            }),
            'highlight': new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: 'rgba(0, 200, 255, 1)',
                    width: 3
                }),
                fill: new ol.style.Fill({
                    color: 'rgba(0, 200, 255, 0.3)'
                })
            }),
            'point': new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 6,
                    fill: new ol.style.Fill({ color: 'rgba(255, 100, 50, 0.8)' }),
                    stroke: new ol.style.Stroke({ color: '#fff', width: 2 })
                })
            })
        };

        return styles[type] || styles['default'];
    }

    async loadData() {
        const selectedTask = stateManager.get('selectedTask');

        if (!selectedTask) {
            console.log('TemplateLayer: No task selected');
            return;
        }

        try {
            eventBus.emit('loading:start');

            // Fetch data from service
            const data = await templateService.getData(selectedTask);

            if (data) {
                this.renderData(data);
            }

        } catch (error) {
            console.error('TemplateLayer: Failed to load data:', error);
        } finally {
            eventBus.emit('loading:end');
        }
    }

    renderData(data) {
        // Clear existing features
        this.source.clear();

        // Render items as features
        if (data.items && Array.isArray(data.items)) {
            data.items.forEach(item => {
                let feature;

                if (item.polygon) {
                    // Polygon coordinates
                    feature = new ol.Feature({
                        geometry: new ol.geom.Polygon([item.polygon])
                    });
                } else if (item.bbox) {
                    // Bounding box: [x1, y1, x2, y2]
                    const [x1, y1, x2, y2] = item.bbox;
                    feature = new ol.Feature({
                        geometry: new ol.geom.Polygon([[
                            [x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]
                        ]])
                    });
                } else if (item.x !== undefined && item.y !== undefined) {
                    // Point
                    feature = new ol.Feature({
                        geometry: new ol.geom.Point([item.x, item.y])
                    });
                    feature.set('type', 'point');
                }

                if (feature) {
                    feature.set('data', item);
                    feature.set('id', item.id);
                    this.source.addFeature(feature);
                }
            });
        }

        console.log(`TemplateLayer: Rendered ${this.source.getFeatures().length} features`);
    }

    show() {
        if (this.layer) {
            this.layer.setVisible(true);
            this.isVisible = true;
        }
    }

    hide() {
        if (this.layer) {
            this.layer.setVisible(false);
            this.isVisible = false;
        }
    }

    setOpacity(opacity) {
        if (this.layer) {
            this.layer.setOpacity(opacity);
        }
    }

    async reload() {
        console.log('TemplateLayer: Reloading data...');
        templateService.clearCache();
        await this.loadData();
    }

    bindEvents() {
        // Toggle visibility from Layers panel
        this.on('template:toggle', (show) => {
            show ? this.show() : this.hide();
        });

        // Opacity changes from accordion
        this.on('template:opacity', (opacity) => {
            this.setOpacity(opacity);
        });

        // Refresh button from accordion
        this.on('template:refresh', () => {
            this.reload();
        });

        // Reload when task changes
        this.on('task:changed', async () => {
            console.log('TemplateLayer: Task changed, reloading...');
            await this.reload();
        });
    }

    unmount() {
        console.log('TemplateLayer: Unmounting...');

        // Remove from Layers panel
        eventBus.emit('layers:remove', 'template');

        // Hide controls accordion
        eventBus.emit('templateControls:hide');

        // Remove layer from map
        const map = stateManager.get('map');
        if (map && this.layer) {
            map.removeLayer(this.layer);
        }

        this.layer = null;
        this.source = null;

        super.unmount();
    }
}

export default TemplateLayer;
sriram@qd3:/home/projects/plugins/signature_search_plugin/template-plugin$ cat template-service/TemplateService.js
// TemplateService.js - API and data handling
// Location: services/TemplateService.js

import { stateManager } from '../core/StateManager.js';

class TemplateService {
    constructor() {
        // Configure your API endpoint
        this.baseUrl = 'http://your-api-server.com/api';

        // Cache for API responses
        this.cache = new Map();

        // Cache TTL in milliseconds (5 minutes)
        this.cacheTTL = 5 * 60 * 1000;
    }

    /**
     * Generate cache key from current state
     */
    getCacheKey(task = null) {
        const selectedTask = task || stateManager.get('selectedTask');
        const biosample = stateManager.get('biosample');
        const section = stateManager.get('section');
        const stain = stateManager.get('stain');

        return `${selectedTask}:${biosample}:${section}:${stain}`;
    }

    /**
     * Check if cached data is still valid
     */
    isCacheValid(cacheKey) {
        if (!this.cache.has(cacheKey)) return false;

        const cached = this.cache.get(cacheKey);
        const now = Date.now();

        return (now - cached.timestamp) < this.cacheTTL;
    }

    /**
     * Get data from cache or fetch from API
     */
    async getData(task = null) {
        const selectedTask = task || stateManager.get('selectedTask');
        const biosample = stateManager.get('biosample');
        const section = stateManager.get('section');
        const stain = stateManager.get('stain');

        if (!selectedTask || !biosample) {
            console.warn('TemplateService: Missing required parameters');
            return null;
        }

        const cacheKey = this.getCacheKey(selectedTask);

        // Return cached data if valid
        if (this.isCacheValid(cacheKey)) {
            console.log('TemplateService: Returning cached data');
            return this.cache.get(cacheKey).data;
        }

        try {
            // Build API URL
            const url = `${this.baseUrl}/endpoint/${selectedTask}/${biosample}/${stain}/${section}`;

            console.log('TemplateService: Fetching from:', url);

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();

            // Transform data if needed
            const transformedData = this.transformResponse(data);

            // Cache the result
            this.cache.set(cacheKey, {
                data: transformedData,
                timestamp: Date.now()
            });

            return transformedData;

        } catch (error) {
            console.error('TemplateService: Fetch error:', error);
            return null;
        }
    }

    /**
     * Transform API response to standardized format
     */
    transformResponse(data) {
        if (Array.isArray(data)) {
            return {
                items: data.map(item => this.transformItem(item)),
                count: data.length
            };
        }

        if (data.results) {
            return {
                items: data.results.map(item => this.transformItem(item)),
                count: data.count || data.results.length
            };
        }

        return data;
    }

    /**
     * Transform individual item
     */
    transformItem(item) {
        return {
            id: item.id || item._id,
            type: item.type || 'default',
            label: item.label || item.name,
            confidence: item.confidence || item.score,
            bbox: item.bbox,
            polygon: item.polygon || item.contour,
            x: item.x || item.center_x,
            y: item.y || item.center_y,
            _original: item
        };
    }

    /**
     * POST data to API
     */
    async postData(endpoint, payload) {
        try {
            const url = `${this.baseUrl}/${endpoint}`;

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            return await response.json();

        } catch (error) {
            console.error('TemplateService: POST error:', error);
            throw error;
        }
    }

    /**
     * Clear all cached data
     */
    clearCache() {
        this.cache.clear();
        console.log('TemplateService: Cache cleared');
    }
}

// Export singleton instance
export const templateService = new TemplateService();
export default TemplateService;
