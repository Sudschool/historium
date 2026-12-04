
        (() => {
            const monthsNominative = [
                'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
                'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
            ];
            const monthsGenitive = [
                'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
                'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
            ];

            const cache = new Map();
            const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Kyiv',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
            let currentYear = Number(parts.year), currentMonth = Number(parts.month)-1, selectedDay = Number(parts.day);
            let requestId = 0;
            const pad = n => String(n).padStart(2,'0');
            async function loadMonth(month) {
                if (!cache.has(month)) {
                    const response = await fetch(`./data/history/${pad(month+1)}.json`);
                    if (!response.ok) throw new Error('HTTP '+response.status);
                    cache.set(month, await response.json());
                }
                return cache.get(month);
            }

            const titleEl = document.getElementById('calMonthTitle');
            const gridEl = document.getElementById('calDaysGrid');
            const eventHeadingEl = document.getElementById('calEventHeading');
            const eventTextEl = document.getElementById('calEventText');

            async function updateEventBox(monthIdx, day) {
                const token = ++requestId;
                const key = `${pad(monthIdx+1)}-${pad(day)}`;
                eventHeadingEl.textContent = `${day} ${monthsGenitive[monthIdx]} · події дня`;
                eventTextEl.textContent = 'Завантаження…';
                try {
                    const events = (await loadMonth(monthIdx))[key] || [];
                    if (token !== requestId) return;
                    eventTextEl.replaceChildren();
                    if (!events.length) eventTextEl.textContent = 'Події ще не додано.';
                    for (const event of events) {
                        const row = document.createElement('div');
                        row.className = 'mb-2';
                        const year = typeof event.year === 'number' && event.year < 0
                            ? `${Math.abs(event.year)} до н. е.` : (event.year ?? 'Рік не зазначено');
                        row.textContent = `${year} — ${event.event}`;
                        eventTextEl.append(row);
                    }
                } catch (error) {
                    if (token === requestId) eventTextEl.textContent = 'Не вдалося завантажити події. Перевірте підключення та файли JSON.';
                }
            }

            function renderCalendar() {
                titleEl.textContent = `${monthsNominative[currentMonth]} ${currentYear}`;
                gridEl.innerHTML = '';

                // День тижня 1-го числа (переводимо з 0=Нд..6=Сб у 0=Пн..6=Нд)
                const firstDayJs = new Date(currentYear, currentMonth, 1).getDay();
                const startOffset = (firstDayJs + 6) % 7;
                const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

                if (selectedDay > daysInMonth) selectedDay = 1;

                // Порожні комірки перед 1-м числом
                for (let i = 0; i < startOffset; i++) {
                    const emptyCell = document.createElement('span');
                    emptyCell.setAttribute('aria-hidden', 'true');
                    gridEl.appendChild(emptyCell);
                }

                // Кнопки днів місяця
                for (let day = 1; day <= daysInMonth; day++) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'history-calendar__day';
                    btn.textContent = String(day);
                    btn.setAttribute('aria-pressed', 'false');

                    if (day === selectedDay) {
                        btn.classList.add('is-active');
                        btn.setAttribute('aria-pressed', 'true');
                    }

                    btn.addEventListener('click', () => {
                        selectedDay = day;
                        renderCalendar();

                    });

                    gridEl.appendChild(btn);
                }

                updateEventBox(currentMonth, selectedDay);
            }

            document.getElementById('calPrev').addEventListener('click', () => {
                currentMonth--;
                if (currentMonth < 0) {
                    currentMonth = 11;
                    currentYear--;
                }
                renderCalendar();
            });

            document.getElementById('calNext').addEventListener('click', () => {
                currentMonth++;
                if (currentMonth > 11) {
                    currentMonth = 0;
                    currentYear++;
                }
                renderCalendar();
            });

            renderCalendar();
        })();
    