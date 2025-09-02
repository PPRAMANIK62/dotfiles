export const INJECTION_SCRIPTS = `
          let isSelectionMode = false;
          let isAnimationMode = false;
          let selectedElement = null;
          let hoveredElement = null;
          let currentNodeId = null;
          let animatableElements = [];
          let controlsElements = [];

          // Add state to track if we've fetched stories
          let storiesFetched = false;

          // Create and inject styles
          const style = document.createElement('style');
          style.textContent = \`
            .fiddle-selected {
              outline: 1px solid blue !important;
            }
            .fiddle-hovered {
              outline: 1px dashed blue !important;
            }
            .fiddle-animatable {
              outline: 1px solid blue !important;
              position: relative;
            }
            .fiddle-controls {
              position: absolute;
              right: 0;
              bottom: 0;
              background: #171717;
              color: white;
              padding: 2px 6px;
              border-radius: 4px;
              font-size: 12px;
              z-index: 1000;
              cursor: pointer;
            }
            .fiddle-loading {
              pointer-events: none !important;
              position: relative !important;
            }
            .fiddle-loading::after {
              content: '';
              position: absolute;
              inset: 0;
              background-color: rgba(75, 75, 75, 0.5);
              animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
              z-index: 1000;
            }
            @keyframes pulse {
              0%, 100% {
                opacity: 0.5;
              }
              50% {
                opacity: 0.2;
              }
            }
          \`;
          document.head.appendChild(style);

          // Add function to fetch component stories (supports both Storybook and AI stories)
          async function fetchComponentStories() {
            if (storiesFetched) {
              console.log('Stories already fetched, skipping...');
              return;
            }

            try {
              // Add cache-busting parameter to prevent browser caching
              const timestamp = Date.now();
              const response = await fetch(\`./index.json?t=\${timestamp}\`, {
                cache: 'no-cache'
              });
              if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

              const data = await response.json();

              // Detect story system type based on response structure
              const isAIStories = data.entries && Object.values(data.entries).some(entry =>
                entry.parameters?.docs?.description?.story || entry.importPath?.includes('./stories/')
              );

              (window.top || window.parent).postMessage({
                type: isAIStories ? 'AI_STORIES_LOADED' : 'STORYBOOK_STORIES_LOADED',
                stories: Object.values(data.entries),
                storySystem: isAIStories ? 'ai' : 'storybook'
              }, '*');

              storiesFetched = true;
            } catch (error) {
              console.error('Error fetching component stories:', error);
              (window.top || window.parent).postMessage({
                type: 'COMPONENT_STORIES_ERROR',
                error: error.message
              }, '*');
            }
          }

          // Maintain backward compatibility
          const fetchStorybookStories = fetchComponentStories;

          window.addEventListener('message', function(event) {
            if (event.source !== window.parent) return;

            if (event.data?.type === 'SELECTION_MODE_CHANGE') {
              isSelectionMode = event.data.enabled;
              currentNodeId = event.data.nodeId;

              // Check if we're in animation mode specifically
              isAnimationMode = event.data.selectionType === 'animate';

              // Clear any existing selection when mode changes
              if (!isSelectionMode && selectedElement) {
                selectedElement.classList.remove('fiddle-selected');
                selectedElement = null;
              }

              // Handle animation mode
              if (isAnimationMode) {
                setupAnimationMode();
              } else {
                cleanupAnimationMode();
              }
            }

            if (event.data?.type === 'CLEAR_SELECTION') {
              if (selectedElement) {
                selectedElement.classList.remove('fiddle-selected');
                selectedElement = null;
              }
            }

            if (event.data?.type === 'UPDATE_ANIMATION') {
              const { configId, elementId, params } = event.data.payload;
              const targetElement = document.querySelector(\`[data-config-id="\${configId || elementId}"]\`);

              if (targetElement) {
                const updateEvent = new CustomEvent('animation:update', {
                  detail: params
                });
                targetElement.dispatchEvent(updateEvent);
              }
            }

            if (event.data?.type === 'SET_LOADING_STATE') {
              const { loading } = event.data;
              if (selectedElement instanceof HTMLElement) {
                if (loading) {
                  selectedElement.classList.add('fiddle-loading');
                  selectedElement.classList.remove('fiddle-selected');
                } else {
                  selectedElement.classList.remove('fiddle-loading');
                }
              }
            }

            // Add handler for fetching stories (supports both Storybook and AI stories)
            if (event.data?.type === 'FETCH_STORYBOOK_STORIES' || event.data?.type === 'FETCH_COMPONENT_STORIES') {
              fetchComponentStories();
            }

            if (event.data?.type === 'RESET_STORYBOOK_FETCH' || event.data?.type === 'RESET_COMPONENT_STORIES') {
              storiesFetched = false;
              fetchComponentStories();
            }
          });

          // Add hover handlers
          document.addEventListener('mouseover', function(event) {
            if (!isSelectionMode) return;

            const target = event.target;
            if (!(target instanceof HTMLElement)) return;

            // Clear previous hover if exists
            if (hoveredElement && hoveredElement !== selectedElement) {
              hoveredElement.classList.remove('fiddle-hovered');
            }

            // Don't hover the selected element
            if (target !== selectedElement) {
              hoveredElement = target;
              target.classList.add('fiddle-hovered');

              // Send hover data to parent
              window.parent.postMessage({
                type: 'HOVER_ELEMENT',
                data: {
                  element: target.tagName.toLowerCase(),
                  id: target.id || 'no-id',
                  classes: Array.from(target.classList).join(' ') || 'no-classes',
                  text: target.textContent?.trim().substring(0, 50) || 'no-text',
                  path: getElementPath(target)
                }
              }, '*');
            }
          });

          document.addEventListener('mouseout', function(event) {
            if (!isSelectionMode) return;

            const target = event.target;
            if (!(target instanceof HTMLElement)) return;

            if (target === hoveredElement && target !== selectedElement) {
              target.classList.remove('fiddle-hovered');
              hoveredElement = null;
            }
          });

          // Add click handler for selection
          document.addEventListener('click', function(event) {
            if (!isSelectionMode) return;
            event.preventDefault();

            // Clear previous selection
            if (selectedElement) {
              selectedElement.classList.remove('fiddle-selected');
            }

            const target = event.target;
            if (target instanceof HTMLElement) {
              // Clear hover state if this was the hovered element
              if (hoveredElement === target) {
                target.classList.remove('fiddle-hovered');
                hoveredElement = null;
              }

              selectedElement = target;
              target.classList.add('fiddle-selected');

              // Get element position relative to iframe
              const rect = target.getBoundingClientRect();

              // Build JSX-like string
              let jsx = '<' + target.tagName.toLowerCase();

              // Check if we're in a React environment by looking for React-specific properties
              const isReactEnvironment = !!(
                document.querySelector('[data-reactroot]') ||
                window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ||
                Array.from(document.querySelectorAll('*')).some(el =>
                  Object.keys(el).some(key => key.startsWith('__react'))
                )
              );

              if (target.id) {
                jsx += ' id="' + target.id + '"';
              }
              if (target.className) {
                // Use appropriate attribute based on environment
                jsx += isReactEnvironment
                  ? ' className="' + target.className + '"'
                  : ' class="' + target.className + '"';
              }

              jsx += '>' + (target.textContent?.trim() || '') + '</' + target.tagName.toLowerCase() + '>';

              // Get stylesheet rules
              const styles = [];
              Array.from(document.styleSheets).forEach(sheet => {
                try {
                  Array.from(sheet.cssRules).forEach(rule => {
                    if (rule instanceof CSSStyleRule && target.matches(rule.selectorText)) {
                      styles.push(\`\${rule.selectorText} { \${rule.style.cssText} }\`);
                    }
                  });
                } catch (e) {
                  // Skip cross-origin stylesheets
                }
              });

              console.log('styles', styles)

              window.parent.postMessage({
                type: 'ELEMENT_SELECTED',
                element: {
                  jsx,
                  styles,
                  position: rect,
                  nodeId: currentNodeId
                }
              }, '*');
            }
          });

          // Helper to get unique path to element
          function getElementPath(element) {
            const path = [];
            let current = element;

            while (current && current !== document.body) {
              let selector = current.tagName.toLowerCase();
              if (current.id) {
                selector += '#' + current.id;
              } else if (current.className) {
                selector += '.' + current.className.split(' ').join('.');
              }
              path.unshift(selector);
              current = current.parentElement;
            }

            return path.join(' > ');
          }

          // Add Vite error overlay observer
          document.addEventListener('DOMContentLoaded', function() {
            function handleErrorOverlay(overlay) {
              if (!(overlay instanceof Element) || !overlay.shadowRoot) {
                console.warn('Invalid error overlay or no shadow root');
                return;
              }

              const shadow = overlay.shadowRoot;
              const messageEl = shadow.querySelector('pre.message');
              const fileEl = shadow.querySelector('pre.file');

              if (!messageEl) {
                console.warn('No message element found in error overlay');
                return;
              }

              const errorMsg = messageEl.innerText.trim() || 'Unknown build error';
              const fileInfo = fileEl ? fileEl.innerText.trim() : 'No file info';

              console.warn('Vite Build Error:', {
                message: errorMsg,
                file: fileInfo,
                timestamp: Date.now()
              });

              window.parent.postMessage({
                type: 'VITE_BUILD_ERROR',
                error: {
                  type: 'vite-build',
                  message: errorMsg,
                  file: fileInfo,
                  timestamp: Date.now()
                }
              }, '*');
            }

            const observer = new MutationObserver((mutations) => {
              mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                  if (
                    node instanceof Element &&
                    node.tagName.toLowerCase() === 'vite-error-overlay'
                  ) {
                    // Give shadow DOM time to attach
                    setTimeout(() => handleErrorOverlay(node), 100);
                  }
                });
              });
            });

            const target = document.body;
            if (target instanceof Node) {
              observer.observe(target, { childList: true, subtree: true });
            } else {
              console.warn('Cannot observe - target is not a Node:', target);
            }
          });

          function initializeAnimatableElements() {
            const elements = document.querySelectorAll('[id]');

            elements.forEach(element => {
              if (element instanceof HTMLElement) {
                element.style.position = element.style.position === 'static' ? 'relative' : element.style.position;
              }
            });
          }

          function setupAnimationMode() {
            // Only make the currently selected element animatable
            if (selectedElement && selectedElement instanceof HTMLElement) {
              selectedElement.classList.add('fiddle-animatable');

              // Generate a unique identifier if the element doesn't have one
              let elementId = selectedElement.dataset.configId || selectedElement.id;
              if (!elementId) {
                // Create a unique ID based on element properties
                const tagName = selectedElement.tagName.toLowerCase();
                const text = selectedElement.textContent?.trim().substring(0, 20) || '';
                const index = Array.from(selectedElement.parentNode?.children || []).indexOf(selectedElement);
                elementId = \`\${tagName}-\${text.replace(/[^a-zA-Z0-9]/g, '')}-\${index}\`;
                selectedElement.dataset.configId = elementId;
              }

              // Create controls div
              const controls = document.createElement('div');
              controls.className = 'fiddle-controls';
              controls.textContent = 'Controls';
              controls.dataset.forConfigId = elementId;

              // Add click handler for controls
              controls.addEventListener('click', function(e) {
                e.stopPropagation();
                const rect = selectedElement.getBoundingClientRect();
                window.parent.postMessage({
                  type: 'ANIMATION_ELEMENT_SELECTED',
                  element: {
                    configId: elementId,
                    position: rect,
                    nodeId: currentNodeId
                  }
                }, '*');
              });

              selectedElement.appendChild(controls);

              // Store references
              animatableElements.push(selectedElement);
              controlsElements.push(controls);

              console.log(\`Animation mode setup: made selected element "\${elementId}" animatable\`);
            } else {
              console.log('Animation mode setup: no element selected');
            }
          }

          // Function to clean up animation mode
          function cleanupAnimationMode() {
            // Remove classes and controls
            animatableElements.forEach(element => {
              element.classList.remove('fiddle-animatable');
            });

            controlsElements.forEach(control => {
              if (control.parentNode) {
                control.parentNode.removeChild(control);
              }
            });

            // Clear arrays
            animatableElements = [];
            controlsElements = [];
          }

          // When initializing
          function initializeAnimations() {
            if (window.__vite__) {
              initializeAnimatableElements();
            } else {
              window.addEventListener('load', initializeAnimatableElements);
            }
          }

          // Call initialization after FIDDLE_INJECTION_READY
          window.parent.postMessage({ type: 'FIDDLE_INJECTION_READY' }, '*');
          initializeAnimations();

          // Reset storiesFetched flag on page load to ensure fresh fetching
          document.addEventListener('DOMContentLoaded', function() {
            storiesFetched = false;
          });

          // Try to fetch stories on load
          if (window.location.pathname === '/iframe.html') {
            fetchComponentStories();
          }
  `;
