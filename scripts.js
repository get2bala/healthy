let feedData = []; // Initialize with empty array
let config = {}; // Initialize config

const feedContainer = document.getElementById('feed-container');

// Fisher-Yates shuffle algorithm to randomize array
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// First fetch config.json
fetch('config.json')
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load config');
        }
        return response.json();
    })
    .then(configData => {
        config = configData; // Store configuration
        // Then fetch the feed data
        return fetch('data.json');
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        feedData = data.cards; // Assign data from the JSON file
        // Randomize the feedData array
        shuffleArray(feedData);
        renderFeed(); // Render feed after data is loaded
    })
    .catch(error => {
        console.error('Error loading data:', error);
    });

function renderFeed() {
    feedData.forEach((item, index) => {
        let cardContent = '';
        
        // Get background color from config rather than data.json
        const getTextBgColor = (index) => {
            const bgColors = Object.values(config.colors.backgrounds.text);
            return bgColors[index % bgColors.length]; // Cycle through available colors
        };
        
        // Generate content based on card type ('image' or 'text')
        if (item.type === 'image') {
            cardContent = `
                <div class="absolute inset-0">
                    <img src="${item.mediaUrl}" alt="${item.title}" class="w-full h-full object-cover">
                    <div class="absolute inset-0 ${config.colors.backgrounds.image.overlay}"></div>
                </div>
                <div class="relative z-10 flex flex-col justify-center items-center h-full p-8 text-center ${config.colors.text.onImage}">
                    <h2 class="${config.typography.title.image}">${item.title}</h2>
                    <p class="${config.typography.body.image}">${item.text}</p>
                </div>
            `;
        } else { // 'text' card
                        // Use index to determine the background color for variety
            const bgColor = getTextBgColor(index);
            
            cardContent = `
                <div class="w-full h-full flex flex-col justify-center items-center p-8 text-center ${bgColor} ${config.colors.text.primary}">
                    <h2 class="${config.typography.title.text}">${item.title}</h2>
                    <p class="${config.typography.body.text}">${item.text}</p>
                </div>
            `;
        }

        // Generate interactions (polls, formulas)
        let interactionHtml = '';
        if (item.interaction) {
            if (item.interaction.type === 'poll') {
                const optionsHtml = item.interaction.options.map(opt => 
                    `<button class="poll-option w-full text-left p-3 border-2 border-white/50 rounded-lg mb-2 text-base font-semibold backdrop-blur-sm bg-white/20 hover:bg-white/30 transition-colors">${opt}</button>`
                ).join('');
                interactionHtml = `<div class="mt-4">${optionsHtml}</div>`;
            } else if (item.interaction.type === 'katex') {
                interactionHtml = `<div class="mt-4 p-3 rounded-lg text-xl font-semibold backdrop-blur-sm bg-white/20 text-center" id="katex-${index}"></div>`;
            }
        }

        const card = document.createElement('article');
        card.className = 'scroll-item w-full relative opacity-0';
        card.innerHTML = `
            <div class="relative w-full h-full max-w-lg mx-auto bg-white shadow-2xl overflow-hidden">
                <div class="${config.typography.bigWord.class} ${item.type === 'image' ? config.colors.text.onImage : 'text-black'}">
                    ${item.bigWord}
                </div>
                ${cardContent}
                <div class="absolute bottom-0 left-0 right-0 p-6 md:p-8 z-20">
                    ${interactionHtml}
                </div>
            </div>
        `;
        feedContainer.appendChild(card);
        
        // Render KaTeX formula if it exists
        if (item.interaction && item.interaction.type === 'katex') {
             katex.render(item.interaction.formula, document.getElementById(`katex-${index}`), {
                throwOnError: false
            });
        }
    });
    
    setupInteractions();
    setupScrollAnimations();
}

// Add event listeners for polls
function setupInteractions() {
    document.querySelectorAll('.poll-option').forEach(button => {
        button.addEventListener('click', (e) => {
            const parent = e.target.parentElement;
            // Remove 'selected' from sibling buttons
            parent.querySelectorAll('.poll-option').forEach(btn => btn.classList.remove('selected'));
            // Add 'selected' to clicked button
            e.target.classList.add('selected');
             // Disable all buttons in this poll after one is selected
            parent.querySelectorAll('.poll-option').forEach(btn => btn.disabled = true);
        });
    });
}

// Animate cards as they scroll into view
function setupScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, { threshold: config.animations.threshold }); // Use threshold from config

    document.querySelectorAll('.scroll-item').forEach(item => {
        observer.observe(item);
    });
}
