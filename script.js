// ===== DOM Elements =====
const header = document.querySelector('.header');
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');
const navLinks = document.querySelectorAll('.nav-link');
const backToTop = document.getElementById('backToTop');
const contactForm = document.getElementById('contactForm');

// ===== Header scroll effect =====
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// ===== Mobile menu =====
hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
});

// Close menu when clicking a link
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
    });
});

// ===== Active nav link on scroll =====
const sections = document.querySelectorAll('section[id]');

function highlightNav() {
    const scrollPos = window.scrollY + 200;

    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionBottom = sectionTop + section.offsetHeight;
        const sectionId = section.getAttribute('id');

        if (scrollPos >= sectionTop && scrollPos < sectionBottom) {
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${sectionId}`) {
                    link.classList.add('active');
                }
            });
        }
    });
}

window.addEventListener('scroll', highlightNav);

// ===== Counter animation =====
function animateCounter(element, target) {
    let current = 0;
    const increment = Math.ceil(target / 60);
    const duration = 2000;
    const stepTime = Math.floor(duration / 60);

    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = current;
    }, stepTime);
}

// Intersection Observer for counters
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const target = parseInt(entry.target.getAttribute('data-target'));
            animateCounter(entry.target, target);
            counterObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-number').forEach(counter => {
    counterObserver.observe(counter);
});

// ===== Back to top button =====
window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
        backToTop.classList.add('show');
    } else {
        backToTop.classList.remove('show');
    }
});

backToTop.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});

// ===== Contact form - Formspree (paszti.roland11@gmail.com) =====
const FORMSPREE_URL = 'https://formspree.io/f/mjgnrzne';

contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(contactForm);
    const data = Object.fromEntries(formData);

    // Validation
    const name = data.name?.trim();
    const email = data.email?.trim();
    const message = data.message?.trim();

    if (!name || !email || !message) {
        showFormMessage('Kérjük, töltse ki a kötelező mezőket!', 'error');
        return;
    }

    if (!isValidEmail(email)) {
        showFormMessage('Kérjük, adjon meg egy érvényes email címet!', 'error');
        return;
    }

    const submitBtn = contactForm.querySelector('.btn-submit');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<span>Küldés...</span> <i class="fas fa-spinner fa-spin"></i>';
    submitBtn.disabled = true;

    try {
        // Küldés a Formspree-n keresztül -> paszti.roland11@gmail.com
        const formDataToSend = new FormData();
        formDataToSend.append('name', name);
        formDataToSend.append('email', email);
        formDataToSend.append('phone', data.phone || '');
        formDataToSend.append('service', data.service || '');
        formDataToSend.append('message', message);
        formDataToSend.append('_subject', 'Új üzenet a BodorColor weboldalról');
        formDataToSend.append('_replyto', email);

        const response = await fetch(FORMSPREE_URL, {
            method: 'POST',
            body: formDataToSend,
            headers: {
                'Accept': 'application/json'
            }
        });

        if (response.ok) {
            showFormMessage('Köszönjük! Üzenetét sikeresen elküldtük. Hamarosan felvesszük Önnel a kapcsolatot!', 'success');
            contactForm.reset();
        } else {
            showFormMessage('Hiba történt a küldés során. Kérjük, próbálja újra később!', 'error');
        }
    } catch (error) {
        console.error('Hálózati hiba:', error);
        showFormMessage('Hiba történt a kapcsolódás során. Kérjük, próbálja újra később!', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showFormMessage(text, type) {
    // Remove existing message
    const existingMsg = contactForm.querySelector('.form-message');
    if (existingMsg) {
        existingMsg.remove();
    }

    const msg = document.createElement('div');
    msg.className = `form-message form-message-${type}`;
    msg.textContent = text;

    // Style the message
    msg.style.padding = '12px 16px';
    msg.style.borderRadius = '6px';
    msg.style.marginBottom = '20px';
    msg.style.fontSize = '0.95rem';
    msg.style.fontWeight = '500';

    if (type === 'error') {
        msg.style.background = '#fef2f2';
        msg.style.color = '#dc2626';
        msg.style.border = '1px solid #fecaca';
    } else {
        msg.style.background = '#f0fdf4';
        msg.style.color = '#16a34a';
        msg.style.border = '1px solid #bbf7d0';
    }

    contactForm.insertBefore(msg, contactForm.firstChild);

    // Auto remove after 5 seconds
    setTimeout(() => {
        msg.remove();
    }, 5000);
}

// ===== Smooth scroll for anchor links (fallback) =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href === '#') return;

        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// ===== Service cards entrance animation =====
const serviceCards = document.querySelectorAll('.service-card');

const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            cardObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.2 });

serviceCards.forEach((card, index) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(40px)';
    card.style.transition = `all 0.6s ease ${index * 0.1}s`;
    cardObserver.observe(card);
});

// ===== Gallery items entrance animation =====
const galleryItems = document.querySelectorAll('.gallery-item');

const galleryObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
            setTimeout(() => {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0) scale(1)';
            }, index * 100);
            galleryObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

galleryItems.forEach(item => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(30px) scale(0.95)';
    item.style.transition = 'all 0.5s ease';
    galleryObserver.observe(item);
});

// ===== Lightbox Gallery =====
let currentSlide = 0;
const slides = document.querySelectorAll('.lightbox-slide');
const totalSlides = slides.length;
const lightbox = document.getElementById('lightbox');
const counter = document.querySelector('.lightbox-counter');

function openLightbox(index) {
    currentSlide = index;
    showSlide(currentSlide);
    lightbox.classList.add('show');
    document.body.style.overflow = 'hidden';
    updateCounter();
}

function closeLightbox() {
    lightbox.classList.remove('show');
    document.body.style.overflow = '';
}

function closeLightboxOutside(e) {
    if (e.target === lightbox) {
        closeLightbox();
    }
}

function changeSlide(direction) {
    currentSlide += direction;
    if (currentSlide < 0) currentSlide = totalSlides - 1;
    if (currentSlide >= totalSlides) currentSlide = 0;
    showSlide(currentSlide);
    updateCounter();
}

function showSlide(index) {
    slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === index);
    });
}

function updateCounter() {
    if (counter) {
        counter.textContent = `${currentSlide + 1} / ${totalSlides}`;
    }
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('show')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') changeSlide(-1);
    if (e.key === 'ArrowRight') changeSlide(1);
});

// Touch/swipe support for lightbox
let touchStartX = 0;
let touchEndX = 0;

lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
});

lightbox.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 50) {
        if (diff > 0) changeSlide(1);
        else changeSlide(-1);
    }
});

// ===== Console greeting =====
console.log('%c BodorColor 🎨 ', 'background: #C9A84C; color: white; font-size: 1.5rem; font-weight: bold; padding: 12px 20px; border-radius: 8px;');
console.log('%c Professzionális festés, gipszkartonozás és lakásfelújítás.', 'font-size: 1rem; color: #64748b;');
