// === KONTAKTNÍ FORMULÁŘ ===

function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);
        
        // Validace
        if (!validateForm(data)) {
            return;
        }
        
        // Zobrazení loading stavu
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Odesílám...';
        submitBtn.disabled = true;
        
        try {
            // Odeslání na server (PHP backend)
            const response = await fetch('php/send-email.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (result.success) {
                showMessage('Zpráva byla úspěšně odeslána!', 'success');
                form.reset();
            } else {
                showMessage('Něco se pokazilo. Zkuste to prosím znovu.', 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            showMessage('Chyba při odesílání. Zkuste to prosím později.', 'error');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

function validateForm(data) {
    const errors = [];
    
    // Validace jména
    if (!data.name || data.name.length < 2) {
        errors.push('Jméno musí mít alespoň 2 znaky');
    }
    
    // Validace emailu
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email)) {
        errors.push('Zadejte platný email');
    }
    
    // Validace telefonu (český formát)
    const phoneRegex = /^(\+420)?[0-9]{9}$/;
    if (data.phone && !phoneRegex.test(data.phone.replace(/\s/g, ''))) {
        errors.push('Zadejte platný telefon');
    }
    
    // Validace zprávy
    if (!data.message || data.message.length < 10) {
        errors.push('Zpráva musí mít alespoň 10 znaků');
    }
    
    if (errors.length > 0) {
        showMessage(errors.join('<br>'), 'error');
        return false;
    }
    
    return true;
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `form-message ${type}`;
    messageDiv.innerHTML = message;
    
    // Přidání do formuláře
    const form = document.getElementById('contactForm');
    form.insertBefore(messageDiv, form.firstChild);
    
    // Automatické skrytí po 5 sekundách
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Inicializace při načtení
document.addEventListener('DOMContentLoaded', initContactForm);