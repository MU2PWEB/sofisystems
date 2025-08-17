/* ===================================================================== */
/* ========================= SOFI-SYSTEMS JAVASCRIPT ========================= */
/* ===================================================================== */

// ================= GLOBÁLNÍ PROMĚNNÉ ================= 
let currentCarouselIndex = 0;
let currentTextIndex = 0;
const rotatingTexts = ['Fotovoltaiku', 'Elektroinstalace', 'Hromosvody', 'Servis FVE', 'Dotace na FVE'];

// ================= HLAVNÍ INICIALIZACE ================= 
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 SOFI-Systems loading...');
    
    // Základní inicializace
    initNavbar();
    initSmoothScroll();
    initLazyLoading();
    initAnimations();
    initCounters();
    checkCookieBar();
    showSpecialAlert();
    
    // Formuláře
    initForms();
    
    // Reference carousel
    initReferencesCarousel();
    initReferenceModal();
    
    // Rotující text s mírným zpožděním pro zajištění načtení DOM
    setTimeout(() => {
        initRotatingText();
    }, 100);
    
    console.log('✅ SOFI-Systems loaded successfully!');
});

// ================= COOKIE BAR SEKCE ================= 
function hideCookieBar() {
    const cookieBar = document.getElementById('cookieBar');
    const navbar = document.getElementById('navbar');
    
    if (cookieBar) {
        cookieBar.classList.add('hidden');
        if (navbar) navbar.style.top = '0';
        localStorage.setItem('cookieBarHidden', 'true');
    }
}

function checkCookieBar() {
    const cookieBar = document.getElementById('cookieBar');
    const navbar = document.getElementById('navbar');
    const isHidden = localStorage.getItem('cookieBarHidden');
    
    if (isHidden === 'true' && cookieBar) {
        cookieBar.classList.add('hidden');
        if (navbar) navbar.style.top = '0';
    }
}

// ================= SPECIÁLNÍ AKCE VYSKAKOVACÍ OKNO ================= 
function showSpecialAlert() {
    const alert = document.getElementById('specialAlert');
    const alertClosed = localStorage.getItem('specialAlertClosed');
    const alertLastShown = localStorage.getItem('specialAlertLastShown');
    const today = new Date().toDateString();
    
    if (!alert) return;
    
    // Zobraz okno pokud nebylo dnes zavřené NEBO bylo naposledy zobrazené před více než 1 dnem
    if (!alertClosed || alertLastShown !== today) {
        setTimeout(() => {
            alert.classList.add('show');
            document.body.classList.add('special-alert-shown');
            localStorage.setItem('specialAlertLastShown', today);
            console.log('🚨 Speciální akce zobrazena');
        }, 3000); // Zobraz po 3 sekundách
    }
}

function closeSpecialAlert() {
    const alert = document.getElementById('specialAlert');
    if (!alert) return;
    
    // Animace skrytí
    alert.classList.remove('show');
    alert.classList.add('hide');
    document.body.classList.remove('special-alert-shown');
    
    // Ulož informaci o zavření
    const today = new Date().toDateString();
    localStorage.setItem('specialAlertClosed', 'true');
    localStorage.setItem('specialAlertLastShown', today);
    
    // Úplné skrytí po animaci
    setTimeout(() => {
        alert.style.display = 'none';
    }, 500);
    
    console.log('✖ Speciální akce zavřena');
}

// ================= NAVIGACE SEKCE ================= 
function initNavbar() {
    const navbar = document.getElementById('navbar');
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navMenu = document.getElementById('navMenu');
    const cookieBar = document.getElementById('cookieBar');
    
    if (!navbar) return;
    
    // Scrolling navbar effect s throttling
    const handleScroll = throttle(() => {
        const currentScrollY = window.scrollY;
        
        if (currentScrollY > 50) {
            navbar.classList.add('scrolled');
            
            if (cookieBar && !cookieBar.classList.contains('hidden')) {
                cookieBar.classList.add('hidden');
                navbar.style.top = '0';
                localStorage.setItem('cookieBarHidden', 'true');
            }
        } else {
            navbar.classList.remove('scrolled');
            
            if (cookieBar && !cookieBar.classList.contains('hidden')) {
                navbar.style.top = '45px';
            } else {
                navbar.style.top = '0';
            }
        }
    }, 16);
    
    window.addEventListener('scroll', handleScroll);
    
    // Mobile menu toggle
    if (mobileMenuToggle && navMenu) {
        mobileMenuToggle.addEventListener('click', () => {
            mobileMenuToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
            document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : '';
        });
        
        // Close mobile menu when clicking on links
        const navLinks = navMenu.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenuToggle.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
        
        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navMenu.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                mobileMenuToggle.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }
}

// ================= HERO SEKCE - ROTUJÍCÍ TEXT ================= 
function initRotatingText() {
    const textContainer = document.querySelector('.rotating-text-container');
    
    if (!textContainer) {
        console.log('⚠️ Rotating text container not found');
        return;
    }
    
    console.log('✅ Initializing rotating text animation');
    
    // Vyčištění kontejneru
    textContainer.innerHTML = '';
    
    // Vytvoření elementů pro každý text
    rotatingTexts.forEach((text, index) => {
        const textElement = document.createElement('span');
        textElement.className = 'rotating-text';
        textElement.textContent = text;
        
        // První text je aktivní
        if (index === 0) {
            textElement.classList.add('active');
        }
        
        textContainer.appendChild(textElement);
    });
    
    const textElements = textContainer.querySelectorAll('.rotating-text');
    let currentIndex = 0;
    
    function rotateText() {
        // Skryj aktuální text
        textElements[currentIndex].classList.remove('active');
        
        // Přejdi na další text
        currentIndex = (currentIndex + 1) % rotatingTexts.length;
        
        // Zobraz nový text s malým zpožděním
        setTimeout(() => {
            textElements[currentIndex].classList.add('active');
        }, 200);
    }
    
    // Spustit animaci každé 3 sekundy
    const intervalId = setInterval(rotateText, 3000);
    
    // Cleanup při opuštění stránky
    window.addEventListener('beforeunload', () => {
        clearInterval(intervalId);
    });
    
    // Export pro debugging
    window.restartRotatingText = function() {
        clearInterval(intervalId);
        textContainer.innerHTML = '';
        initRotatingText();
    };
    
    console.log('🔥 Rotating text animation started');
}

// ================= UTILITY FUNKCE ================= 
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        max-width: 350px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        animation: slideInRight 0.3s ease;
        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

function formatPrice(price) {
    return new Intl.NumberFormat('cs-CZ').format(Math.round(price));
}

// ================= SMOOTH SCROLL ================= 
function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');
    
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            
            if (targetId === '#' || !targetId) return;
            
            const targetSection = document.querySelector(targetId);
            if (!targetSection) return;
            
            e.preventDefault();
            
            const navHeight = document.getElementById('navbar')?.offsetHeight || 80;
            const targetPosition = targetSection.offsetTop - navHeight - 20;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        });
    });
}

// ================= LAZY LOADING ================= 
function initLazyLoading() {
    const images = document.querySelectorAll('img[loading="lazy"]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        });
        
        images.forEach(img => {
            imageObserver.observe(img);
        });
    }
}

// ================= ANIMACE ================= 
function initAnimations() {
    const animatedElements = document.querySelectorAll('.fade-in-up, .fade-in-left, .fade-in-right');
    
    if ('IntersectionObserver' in window) {
        const animationObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const delay = entry.target.getAttribute('data-delay') || 0;
                    
                    setTimeout(() => {
                        entry.target.classList.add('animated');
                    }, delay);
                    
                    animationObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });
        
        animatedElements.forEach(element => {
            animationObserver.observe(element);
        });
    } else {
        animatedElements.forEach(element => {
            element.classList.add('animated');
        });
    }
}

// ================= POČÍTADLA SEKCE ================= 
function initCounters() {
    const counters = document.querySelectorAll('.number[data-target], .why-number[data-target]');
    
    if (counters.length === 0) return;
    
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                counterObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    
    counters.forEach(counter => {
        counterObserver.observe(counter);
    });
}

function animateCounter(counter) {
    const target = parseInt(counter.getAttribute('data-target'));
    if (!target) return;
    
    const suffix = counter.textContent.includes('%') ? '%' : 
                  counter.textContent.includes('+') ? '+' : 
                  counter.textContent.includes('Kč') ? ' Kč' : '';
    
    const duration = 2000;
    const increment = target / (duration / 16);
    let current = 0;
    
    const updateCounter = () => {
        current += increment;
        
        if (current < target) {
            counter.textContent = Math.floor(current) + suffix;
            requestAnimationFrame(updateCounter);
        } else {
            counter.textContent = target + suffix;
        }
    };
    
    updateCounter();
}

// ================= REFERENCE SEKCE - DATA ================= 
const referencesData = {
    1: {
        title: "FVE 8,5 kWp - Brno",
        category: "Fotovoltaika",
        description: "Realizace fotovoltaické elektrárny na rodinném domě v Brně. Systém se skládá z 24 monokrystalických panelů s celkovým výkonem 8,5 kWp. Roční výroba dosahuje aproximatně 8 500 kWh, což pokrývá 85% spotřeby domácnosti.",
        image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop",
        specs: {
            "Výkon": "8,5 kWp",
            "Počet panelů": "24 ks",
            "Typ panelů": "Monokrystalické 355 Wp",
            "Střídač": "Huawei SUN2000-8KTL",
            "Roční výroba": "~8 500 kWh",
            "Rok realizace": "2024",
            "Úspora za rok": "~45 000 Kč"
        },
        gallery: [
            "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?w=400&h=300&fit=crop"
        ]
    },
    2: {
        title: "Hromosvod - Olomouc",
        category: "Hromosvod",
        description: "Kompletní ochrana rodinného domu před bleskem podle ČSN EN 62305. Instalace zahrnuje jímací soustavu, svodné vedení a uzemnění s měřením přechodového odporu.",
        image: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&h=600&fit=crop",
        specs: {
            "Typ ochrany": "Aktivní jímací tyč",
            "Norma": "ČSN EN 62305",
            "Poloměr ochrany": "45 m",
            "Materiál": "Měď/pozinek",
            "Uzemnění": "Základový zemník",
            "Rok realizace": "2024",
            "Revize": "Každé 2 roky"
        },
        gallery: [
            "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1565636225852-3b0e72abc160?w=400&h=300&fit=crop"
        ]
    },
    3: {
        title: "Elektroinstalace RD - Prostějov",
        category: "Elektroinstalace",
        description: "Kompletní elektroinstalace novostavby rodinného domu včetně chytré domácnosti. Projekt zahrnuje silnoproudé i slaboproudé instalace, LED osvětlení a automatizaci.",
        image: "https://images.unsplash.com/photo-1565636225852-3b0e72abc160?w=800&h=600&fit=crop",
        specs: {
            "Plocha domu": "180 m²",
            "Počet místností": "6",
            "Hlavní rozvaděč": "ABB System pro M",
            "Smart Home": "KNX systém",
            "Osvětlení": "100% LED",
            "Rok realizace": "2023",
            "Revize": "Zahrnuta v ceně"
        },
        gallery: [
            "https://images.unsplash.com/photo-1565636225852-3b0e72abc160?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1580571338965-f5ac8165c924?w=400&h=300&fit=crop"
        ]
    },
    4: {
        title: "Převzetí FVE - Blansko",
        category: "Záchranná akce",
        description: "Převzetí a dokončení fotovoltaické elektrárny po zkrachovalé firmě. Oprava chybné instalace, doplnění chybějících komponentů a zprovoznění celého systému.",
        image: "https://images.unsplash.com/photo-1589990768172-61c1095bac40?w=800&h=600&fit=crop",
        specs: {
            "Původní stav": "Nefunkční",
            "Problém": "Špatné zapojení střídače",
            "Řešení": "Přepojení a kalibrace",
            "Výsledek": "100% funkční systém",
            "Doba opravy": "3 dny",
            "Rok převzetí": "2024",
            "Záruka": "5 let na opravu"
        },
        gallery: [
            "https://images.unsplash.com/photo-1589990768172-61c1095bac40?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=300&fit=crop"
        ]
    },
    5: {
        title: "FVE + baterie - Znojmo",
        category: "Fotovoltaika",
        description: "Hybridní fotovoltaický systém s bateriemi pro maximální soběstačnost. Kombinace 6,5 kWp panelů s 10 kWh úložištěm umožňuje 80% energetickou nezávislost.",
        image: "https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?w=800&h=600&fit=crop",
        specs: {
            "Výkon FVE": "6,5 kWp",
            "Kapacita baterie": "10 kWh",
            "Typ baterie": "LiFePO4",
            "Soběstačnost": "80%",
            "Hybridní střídač": "Huawei SUN2000",
            "Rok realizace": "2024",
            "Monitoring": "Aplikace FusionSolar"
        },
        gallery: [
            "https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop"
        ]
    },
    6: {
        title: "FVE na výrobní hale - Hodonín",
        category: "Fotovoltaika",
        description: "Velká fotovoltaická instalace na střeše výrobní haly. Systém s výkonem 25 kWp pokrývá významnou část energetických potřeb provozu.",
        image: "https://images.unsplash.com/photo-1593941707874-ef25b8b4a92b?w=800&h=600&fit=crop",
        specs: {
            "Výkon": "25 kWp",
            "Počet panelů": "68 ks",
            "Typ střechy": "Trapézový plech",
            "Roční výroba": "~26 000 kWh",
            "Úspora za rok": "~140 000 Kč",
            "Rok realizace": "2023",
            "Typ zákazníka": "Průmysl"
        },
        gallery: [
            "https://images.unsplash.com/photo-1593941707874-ef25b8b4a92b?w=400&h=300&fit=crop",
            "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&h=300&fit=crop"
        ]
    }
};

// ================= REFERENCE CAROUSEL SEKCE ================= 
function initReferencesCarousel() {
    const carousel = document.getElementById('referencesCarousel');
    const prevBtn = document.getElementById('refCarouselPrev');
    const nextBtn = document.getElementById('refCarouselNext');
    
    if (!carousel || !prevBtn || !nextBtn) return;
    
    let currentPosition = 0;
    const cardWidth = 350 + 30; // šířka karty + gap
    const cardsToShow = getCardsToShow();
    const maxPosition = Math.max(0, carousel.children.length - cardsToShow);
    
    function getCardsToShow() {
        const containerWidth = carousel.parentElement.clientWidth - 120; // minus padding for buttons
        return Math.floor(containerWidth / cardWidth);
    }
    
    function updateCarousel() {
        const translateX = -(currentPosition * cardWidth);
        carousel.style.transform = `translateX(${translateX}px)`;
        
        // Update button states
        prevBtn.disabled = currentPosition === 0;
        nextBtn.disabled = currentPosition >= maxPosition;
    }
    
    function nextSlide() {
        if (currentPosition < maxPosition) {
            currentPosition++;
            updateCarousel();
        }
    }
    
    function prevSlide() {
        if (currentPosition > 0) {
            currentPosition--;
            updateCarousel();
        }
    }
    
    // Event listeners
    nextBtn.addEventListener('click', nextSlide);
    prevBtn.addEventListener('click', prevSlide);
    
    // Touch/swipe support
    let startX = 0;
    let isDragging = false;
    
    carousel.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        isDragging = true;
    });
    
    carousel.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        e.preventDefault();
    });
    
    carousel.addEventListener('touchend', (e) => {
        if (!isDragging) return;
        const endX = e.changedTouches[0].clientX;
        const diff = startX - endX;
        
        if (Math.abs(diff) > 50) {
            if (diff > 0) {
                nextSlide();
            } else {
                prevSlide();
            }
        }
        isDragging = false;
    });
    
    // Resize handler
    window.addEventListener('resize', () => {
        const newCardsToShow = getCardsToShow();
        const newMaxPosition = Math.max(0, carousel.children.length - newCardsToShow);
        
        if (currentPosition > newMaxPosition) {
            currentPosition = newMaxPosition;
        }
        updateCarousel();
    });
    
    // Initial update
    updateCarousel();
    
    // Auto-scroll 
    let autoScrollInterval = setInterval(() => {
        if (currentPosition >= maxPosition) {
            currentPosition = 0;
        } else {
            currentPosition++;
        }
        updateCarousel();
    }, 4000);
    
    // Pause auto-scroll on hover
    carousel.addEventListener('mouseenter', () => {
        clearInterval(autoScrollInterval);
    });
    
    carousel.addEventListener('mouseleave', () => {
        autoScrollInterval = setInterval(() => {
            if (currentPosition >= maxPosition) {
                currentPosition = 0;
            } else {
                currentPosition++;
            }
            updateCarousel();
        }, 4000);
    });
    
    // Add click handlers for modal
    const cards = carousel.querySelectorAll('.reference-card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            const refId = card.getAttribute('data-ref-id');
            openReferenceModal(refId);
        });
    });
}

// ================= REFERENCE MODAL SEKCE ================= 
function initReferenceModal() {
    // Funkce je volána v hlavní inicializaci
    console.log('✅ Reference modal initialized');
}

function openReferenceModal(refId) {
    const modal = document.getElementById('referenceModal');
    const modalContent = document.getElementById('modalReferenceContent');
    const data = referencesData[refId];
    
    if (!data || !modal || !modalContent) return;
    
    // Kategorie barvy
    const categoryColors = {
        'Fotovoltaika': '#2d6a3e',
        'Hromosvod': '#7c3aed',
        'Elektroinstalace': '#059669',
        'Záchranná akce': '#ea580c'
    };
    
    const categoryColor = categoryColors[data.category] || '#2d6a3e';
    
    // Generování modal obsahu
    const modalHTML = `
        <div class="modal-ref-header">
            <img src="${data.image}" alt="${data.title}">
        </div>
        <div class="modal-ref-info">
            <div class="modal-ref-category" style="background: ${categoryColor}">${data.category}</div>
            <h2 class="modal-ref-title">${data.title}</h2>
            <p class="modal-ref-description">${data.description}</p>
            
            <div class="modal-ref-specs">
                ${Object.entries(data.specs).map(([key, value]) => `
                    <div class="modal-spec-item">
                        <div class="modal-spec-label">${key}</div>
                        <div class="modal-spec-value">${value}</div>
                    </div>
                `).join('')}
            </div>
            
            ${data.gallery && data.gallery.length > 0 ? `
                <div class="modal-ref-gallery">
                    <h4>Fotogalerie</h4>
                    <div class="modal-gallery-grid">
                        ${data.gallery.map(img => `
                            <div class="modal-gallery-item">
                                <img src="${img}" alt="Reference foto">
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    modalContent.innerHTML = modalHTML;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Add gallery lightbox functionality
    const galleryItems = modalContent.querySelectorAll('.modal-gallery-item');
    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            const img = item.querySelector('img');
            window.open(img.src.replace('w=400&h=300', 'w=1200&h=900'), '_blank');
        });
    });
    
    console.log(`📋 Otevřen detail reference: ${data.title}`);
}

function closeReferenceModal() {
    const modal = document.getElementById('referenceModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
        console.log('✖ Reference modal zavřen');
    }
}

// ================= FORMULÁŘE SEKCE ================= 
function initForms() {
    initQuickCalc();
    initContactForm();
}

// Rychlá kalkulace
function initQuickCalc() {
    const form = document.getElementById('quickCalcForm');
    if (!form) return;
    
    const submitBtn = form.querySelector('button[type="submit"]');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!validateQuickCalc()) {
            showNotification('Prosím vyplňte všechna povinná pole správně', 'error');
            return;
        }
        
        setQuickCalcSubmitState(true);
        
        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);
            
            // Simulace odeslání (později lze nahradit skutečným API callem)
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            showNotification('Kalkulace byla odeslána! Ozveme se vám do 24 hodin.', 'success');
            
            // Zobraz orientační kalkulaci
            showCalculationResult(generateCalculation(data));
            form.reset();
        } catch (error) {
            console.error('Quick calc error:', error);
            showNotification('Chyba při odesílání. Zkuste to později nebo zavolejte 602 702 417.', 'error');
        } finally {
            setQuickCalcSubmitState(false);
        }
    });
    
    function validateQuickCalc() {
        const phone = form.querySelector('[name="phone"]').value.trim();
        const email = form.querySelector('[name="email"]').value.trim();
        const consumption = form.querySelector('[name="consumption"]').value;
        
        if (!phone || !email || !consumption) return false;
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return false;
        
        const phoneRegex = /^(\+420)?[0-9\s]{9,}$/;
        if (!phoneRegex.test(phone)) return false;
        
        return true;
    }
    
    function setQuickCalcSubmitState(isSubmitting) {
        if (isSubmitting) {
            submitBtn.textContent = 'Odesílám...';
            submitBtn.disabled = true;
        } else {
            submitBtn.textContent = 'Získat kalkulaci zdarma';
            submitBtn.disabled = false;
        }
    }
}

function generateCalculation(data) {
    const consumptionRanges = {
        'do-3000': { min: 2000, max: 3000 },
        '3000-5000': { min: 3000, max: 5000 },
        '5000-8000': { min: 5000, max: 8000 },
        'nad-8000': { min: 8000, max: 12000 }
    };
    
    const range = consumptionRanges[data.consumption];
    const avgConsumption = (range.min + range.max) / 2;
    
    // Orientační výpočet
    const recommendedPower = Math.round((avgConsumption / 1000) * 0.8 * 10) / 10;
    const panels = Math.ceil(recommendedPower / 0.41); // 410W panely
    const pricePerKwp = data.type === 'rd' ? 35000 : 32000;
    const totalPrice = recommendedPower * pricePerKwp;
    const subsidy = data.type === 'rd' ? Math.min(200000, totalPrice * 0.5) : 0;
    const finalPrice = totalPrice - subsidy;
    const annualSavings = avgConsumption * 5.5; // 5.5 Kč/kWh
    const paybackYears = Math.round((finalPrice / annualSavings) * 10) / 10;
    
    return {
        power: recommendedPower,
        panels: panels,
        subsidy: subsidy,
        finalPrice: finalPrice,
        annualSavings: annualSavings,
        paybackYears: paybackYears
    };
}

function showCalculationResult(calculation) {
    const resultHTML = `
        <div class="calculation-result" style="
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            padding: 30px;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.2);
            z-index: 10000;
            max-width: 500px;
            width: 90%;
        ">
            <div style="text-align: center; margin-bottom: 20px;">
                <h3 style="color: #2d6a3e; margin: 0 0 10px 0;">📊 Orientační kalkulace</h3>
                <p style="color: #666; margin: 0;">Podrobnou nabídku vám pošleme do 24 hodin</p>
            </div>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <span>Doporučený výkon:</span>
                    <strong>${calculation.power} kWp</strong>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <span>Počet panelů:</span>
                    <strong>${calculation.panels} ks</strong>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <span>Dotace NZÚ:</span>
                    <strong style="color: #10b981;">-${formatPrice(calculation.subsidy)} Kč</strong>
                </div>
                <hr style="margin: 15px 0; border: none; border-top: 1px solid #e5e7eb;">
                <div style="display: flex; justify-content: space-between; font-size: 18px;">
                    <span><strong>Cena po dotaci:</strong></span>
                    <strong style="color: #2d6a3e;">${formatPrice(calculation.finalPrice)} Kč</strong>
                </div>
            </div>
            
            <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
                <div><strong>💰 Roční úspora:</strong> ${formatPrice(calculation.annualSavings)} Kč</div>
                <div><strong>📈 Návratnost:</strong> ${calculation.paybackYears} let</div>
            </div>
            
            <button onclick="this.parentElement.remove(); document.querySelector('.overlay').remove();" style="
                width: 100%;
                padding: 12px;
                background: #2d6a3e;
                color: white;
                border: none;
                border-radius: 10px;
                font-weight: 600;
                cursor: pointer;
            ">Zavřít</button>
        </div>
        
        <div class="overlay" onclick="this.nextElementSibling.remove(); this.remove();" style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 9999;
        "></div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', resultHTML);
}

// Kontaktní formulář
function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;
    
    const submitBtn = form.querySelector('#submitBtn') || form.querySelector('button[type="submit"]');
    const messageDiv = document.getElementById('formMessage');
    
    form.addEventListener('submit', handleFormSubmit);
    
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => clearFieldError(input));
    });
    
    const phoneInput = form.querySelector('#phone') || form.querySelector('[name="phone"]');
    if (phoneInput) {
        phoneInput.addEventListener('input', formatPhone);
    }
    
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        if (!validateForm()) {
            showFormMessage('Prosím opravte chyby ve formuláři', 'error');
            return;
        }
        
        setSubmitState(true);
        
        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);
            
            // Simulace odeslání (později lze nahradit skutečným API callem)
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            showFormMessage('Děkujeme! Vaše zpráva byla odeslána. Ozveme se vám do 24 hodin.', 'success');
            form.reset();
            clearAllErrors();
        } catch (error) {
            console.error('Form error:', error);
            showFormMessage('Chyba při odesílání. Zkuste to později nebo zavolejte 602 702 417.', 'error');
        } finally {
            setSubmitState(false);
        }
    }
    
    function validateForm() {
        let isValid = true;
        const requiredFields = form.querySelectorAll('[required]');
        
        requiredFields.forEach(field => {
            if (!validateField(field)) {
                isValid = false;
            }
        });
        
        return isValid;
    }
    
    function validateField(element) {
        const value = element.value.trim();
        let isValid = true;
        let message = '';
        
        if (element.hasAttribute('required') && !value) {
            isValid = false;
            message = 'Toto pole je povinné';
        } else if (element.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            isValid = false;
            message = 'Zadejte platný e-mail';
        } else if (element.name === 'phone' && value && !/^(\+420)?[0-9\s]{9,}$/.test(value)) {
            isValid = false;
            message = 'Zadejte platný český telefon';
        }
        
        setFieldState(element, isValid, message);
        return isValid;
    }
    
    function setFieldState(element, isValid, message) {
        const formGroup = element.closest('.form-group');
        if (!formGroup) return;
        
        let errorElement = formGroup.querySelector('.error-message');
        
        if (!errorElement) {
            errorElement = document.createElement('span');
            errorElement.className = 'error-message';
            formGroup.appendChild(errorElement);
        }
        
        formGroup.classList.remove('error', 'success');
        
        if (!isValid && message) {
            formGroup.classList.add('error');
            errorElement.textContent = message;
        } else if (isValid && element.value.trim()) {
            formGroup.classList.add('success');
            errorElement.textContent = '';
        } else {
            errorElement.textContent = '';
        }
    }
    
    function clearFieldError(element) {
        const formGroup = element.closest('.form-group');
        if (!formGroup) return;
        
        formGroup.classList.remove('error');
        
        if (!element.value.trim()) {
            formGroup.classList.remove('success');
            const errorElement = formGroup.querySelector('.error-message');
            if (errorElement) errorElement.textContent = '';
        }
    }
    
    function clearAllErrors() {
        const formGroups = form.querySelectorAll('.form-group');
        formGroups.forEach(group => {
            group.classList.remove('error', 'success');
            const errorElement = group.querySelector('.error-message');
            if (errorElement) errorElement.textContent = '';
        });
    }
    
    function formatPhone(e) {
        let value = e.target.value.replace(/\D/g, '');
        
        if (value && !value.startsWith('420')) {
            if (value.length === 9) {
                value = '420' + value;
            }
        }
        
        if (value.startsWith('420')) {
            value = value.replace(/^420(\d{0,3})(\d{0,3})(\d{0,3}).*/, function(match, p1, p2, p3) {
                let formatted = '+420';
                if (p1) formatted += ' ' + p1;
                if (p2) formatted += ' ' + p2;
                if (p3) formatted += ' ' + p3;
                return formatted;
            });
        }
        
        e.target.value = value;
    }
    
    function setSubmitState(isSubmitting) {
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoading = submitBtn.querySelector('.btn-loading');
        
        if (btnText && btnLoading) {
            if (isSubmitting) {
                btnText.style.display = 'none';
                btnLoading.style.display = 'flex';
                submitBtn.disabled = true;
            } else {
                btnText.style.display = 'block';
                btnLoading.style.display = 'none';
                submitBtn.disabled = false;
            }
        } else {
            if (isSubmitting) {
                submitBtn.textContent = 'Odesílám...';
                submitBtn.disabled = true;
            } else {
                submitBtn.textContent = 'Odeslat zprávu';
                submitBtn.disabled = false;
            }
        }
    }
    
    function showFormMessage(message, type) {
        if (messageDiv) {
            messageDiv.className = `form-message ${type}`;
            messageDiv.textContent = message;
            messageDiv.style.display = 'block';
            
            messageDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            
            if (type === 'success') {
                setTimeout(() => {
                    messageDiv.style.display = 'none';
                }, 8000);
            }
        } else {
            showNotification(message, type);
        }
    }
}