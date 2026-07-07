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
