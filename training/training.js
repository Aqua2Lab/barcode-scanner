(function () {
  var STEPS = [
    {
      title: 'Welcome',
      text: 'We count so the store knows what is really here. A careful count helps us keep the right stock and place the right orders. Take your time and count what you see.',
      image: 'training/step-01.png',
      alt: 'Inventory Count start page'
    },
    {
      title: 'Which link to use',
      text: 'Chevron uses https://aqua2lab.github.io/barcode-scanner/ . OutRun uses https://aqua2lab.github.io/barcode-scanner/?store=outrun . The OutRun link already picks Thomasville Outrun. Save your store link to your home screen so you can open it fast next time.',
      image: 'training/step-02.png',
      alt: 'OutRun link with Thomasville Outrun already selected'
    },
    {
      title: 'Start page',
      text: 'Pick the store you are counting for. Type your name. The start page is long, so scroll down and tap Next.',
      image: 'training/step-03.png',
      alt: 'Store selected, cashier name typed, and Next button'
    },
    {
      title: 'Allow the camera',
      text: 'When your phone asks, tap Allow so the camera can scan. If you see Camera blocked, open the browser settings, allow the camera, and reload the page. You can still type the UPC if the camera stays blocked.',
      image: 'training/step-04.png',
      alt: 'Camera blocked message on the count screen'
    },
    {
      title: 'Scan the barcode',
      text: 'Point the camera at the barcode and hold still. You will hear a beep. UPC LOCKED means the scan worked. The camera pauses while you count this item. If the page says the code is not in the store list, tap Type UPC instead and type the digits under the barcode.',
      image: 'training/step-05.png',
      alt: 'UPC LOCKED after a successful scan'
    },
    {
      title: 'Type the UPC',
      text: 'If a pack will not scan, tap Type UPC instead. Type the digits printed under the barcode. Then tap Use this UPC.',
      image: 'training/step-06.png',
      alt: 'Type UPC instead box with the digits under the barcode'
    },
    {
      title: 'No barcode or damaged barcode',
      text: 'If a product has no barcode, tap No barcode, take one photo of the product, and enter the count. The manager will make a barcode for it.',
      image: 'training/step-07.png',
      alt: 'No barcode screen with a required product photo and count boxes'
    },
    {
      title: 'Check the item',
      text: 'Found in Modisoft shows the product name from the store list. Retail is the price for this store. Check that the name and price match the item in your hand.',
      image: 'training/step-08.png',
      alt: 'Found in Modisoft name and retail price'
    },
    {
      title: 'Product name',
      text: 'If the name is wrong, edit the product name box. You can also tap the mic and say the name. Whatever is in the box is what gets saved. If no name is found, you must enter one.',
      image: 'training/step-09.png',
      alt: 'Product name box and microphone button'
    },
    {
      title: 'Read the label',
      text: 'Read name from label is optional. It shows when no name was found. Point the camera at the product name, then tap Done when the name looks right. You can skip this and type the name yourself.',
      image: 'training/step-10.png',
      alt: 'Read name from label screen'
    },
    {
      title: 'New or unknown product',
      text: 'If the camera says the code is not in the store list, tap Type UPC instead and type the digits under the barcode. Then count it as a new product. Type the name from the label, or use Read name from label. The row is marked NEW ITEM so a manager can add it to Modisoft. A photo is optional.',
      image: 'training/step-11.png',
      alt: 'NEW ITEM flag after scanning a UPC that is not in the store list'
    },
    {
      title: 'Enter the quantities',
      text: 'Shelf qty is what is on the shelf or display. Stock qty is the back stock. Order qty is how many to order. Count items, not cartons. A carton of 10 counts as 10.',
      image: 'training/step-12.png',
      alt: 'Shelf, stock, and order quantity boxes'
    },
    {
      title: 'Item already counted',
      text: 'If this item was counted before, you will see Last count with a name and time. The boxes fill with those numbers. Change them to what is there now. Enter the full current number, not just the extra amount, then tap Save.',
      image: 'training/step-13.png',
      alt: 'Last count by Maya with quantities already filled in'
    },
    {
      title: 'Save the count',
      text: 'A comment is optional. Tap Save. A green check message means the count was saved. The form then clears so you can scan the next item.',
      image: 'training/step-14.png',
      alt: 'Optional comment and Save button'
    },
    {
      title: 'Next item',
      text: 'If you scanned the wrong item, tap Reset scan. The camera starts again. Then scan the next item.',
      image: 'training/step-15.png',
      alt: 'Camera ready again and Reset scan button'
    },
    {
      title: 'Check the store',
      text: 'The red line at the top shows which store you are counting. Tap Change store if it is wrong. Always check that you are counting the right store.',
      image: 'training/step-16.png',
      alt: 'Red store line and Change store button'
    },
    {
      title: 'Good habits',
      text: 'Use good light and hold the phone steady. Count carefully. Each save makes one row for that item.',
      image: 'training/step-17.png',
      alt: 'Camera ready to scan the next barcode'
    }
  ];

  var QUIZ = [
    {
      q: 'Why do we count inventory?',
      choices: ['To keep stock and orders accurate', 'To change the shelf price', 'To close the store early', 'To delete old barcodes'],
      answer: 0,
      explain: 'A careful count shows what is really here, so stock and orders stay accurate.'
    },
    {
      q: 'Which link should an OutRun cashier use?',
      choices: ['The Chevron link with no store in it', 'https://aqua2lab.github.io/barcode-scanner/?store=outrun', 'A photo of any barcode', 'The item photo page only'],
      answer: 1,
      explain: 'OutRun cashiers use the link that ends with ?store=outrun. Then save it to the home screen.'
    },
    {
      q: 'What do you do on the start page?',
      choices: ['Tap Save first', 'Pick the store, type your name, then tap Next', 'Turn the phone off', 'Skip your name'],
      answer: 1,
      explain: 'Pick the store, type your name, and tap Next before you scan.'
    },
    {
      q: 'What should you do if the screen says Camera blocked?',
      choices: ['Guess the barcode', 'Allow the camera in browser settings and reload', 'Leave the count blank', 'Change the retail price'],
      answer: 1,
      explain: 'Allow camera access in the browser settings and reload. You can also type the UPC.'
    },
    {
      q: 'What does UPC LOCKED mean?',
      choices: ['The scan failed', 'The scan worked and the camera is paused for this item', 'The store is closed', 'You must start over'],
      answer: 1,
      explain: 'UPC LOCKED means the scan worked. The camera pauses while you count that item.'
    },
    {
      q: 'A pack will not scan. What do you do?',
      choices: ['Skip the item', 'Tap Type UPC instead and type the digits under the barcode', 'Scan a different product', 'Turn off the lights'],
      answer: 1,
      explain: 'Tap Type UPC instead and type the digits printed under the barcode.'
    },
    {
      q: 'The screen says Found in Modisoft and shows a retail price. What do you check?',
      choices: ['That the name and price match the item in your hand', 'That the price is always zero', 'That the name can stay blank', 'That you should hide the price'],
      answer: 0,
      explain: 'Check that the Modisoft name and this store\'s retail price match the item in your hand.'
    },
    {
      q: 'No product name was found. What must you do?',
      choices: ['Save with a blank name', 'Enter a name by typing, using the mic, or reading the label', 'Skip the item', 'Change the store'],
      answer: 1,
      explain: 'You must enter a product name. Whatever is in the box is what gets saved. Read name from label is optional.'
    },
    {
      q: 'A carton holds 10 packs, and this item was counted before. What do you enter?',
      choices: ['Count the carton as 1 and add only the extra packs', 'Count 10 items, and enter the full number that is there now', 'Leave the old numbers even if they are wrong', 'Enter a negative number'],
      answer: 1,
      explain: 'Count items, not cartons. A carton of 10 counts as 10. If Last count is showing, enter the full current number, not just the extra amount.'
    },
    {
      q: 'After you tap Save, what should you check?',
      choices: ['Only the retail price', 'The green saved message, then the red store line before the next item', 'That the camera stays locked forever', 'That the comment is required'],
      answer: 1,
      explain: 'A green check means the count was saved. A comment is optional. Tap Reset scan to scan the next item. Always check the red store line, and use good light.'
    },
    {
      q: 'A product has no barcode, or the digits are too damaged to read. What do you do?',
      choices: ['Skip the item', 'Tap No barcode, take one photo of the product, and enter the count', 'Guess a barcode from another pack', 'Save with no photo'],
      answer: 1,
      explain: 'Tap No barcode, take one photo of the product, and enter the count. The manager will make a barcode for it.'
    },
    {
      q: 'The UPC is not in the store list. What should you do?',
      choices: ['Skip the item', 'Type the UPC, count it, type the name from the label, and save. The row is marked NEW ITEM', 'Change the retail price', 'Use a different store'],
      answer: 1,
      explain: 'Tap Type UPC instead and type the digits under the barcode. Then count the new product and type the name from the label. The row is marked NEW ITEM so a manager can add it to Modisoft.'
    }
  ];

  var state = {
    screen: 'start',
    name: '',
    step: 0,
    quiz: 0,
    score: 0,
    picked: null,
    answers: [],
    muted: false,
    unlocked: false
  };

  function quizScore() {
    var total = 0;
    for (var i = 0; i < QUIZ.length; i++) {
      if (state.answers[i] === QUIZ[i].answer) total += 1;
    }
    return total;
  }

  function speak(text) {
    if (!state.unlocked || state.muted || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var line = new SpeechSynthesisUtterance(text);
    line.lang = 'en-US';
    line.rate = 1;
    window.speechSynthesis.speak(line);
  }

  function stopSpeech() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function el(html) {
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    return wrap;
  }

  function render() {
    var app = document.getElementById('app');
    app.innerHTML = '';
    if (state.screen === 'start') app.appendChild(startView());
    else if (state.screen === 'steps') app.appendChild(stepView());
    else if (state.screen === 'quiz') app.appendChild(quizView());
    else app.appendChild(scoreView());
  }

  function startView() {
    var node = el(
      '<section class="card">' +
        '<h1>Cashier training</h1>' +
        '<p>This short lesson shows how to count inventory on your phone. It reads each step out loud.</p>' +
        '<p>Type your name. Your manager can see it on the score screen.</p>' +
        '<label for="cashierName">Your name</label>' +
        '<input id="cashierName" autocomplete="name" placeholder="Your name">' +
        '<p class="note" id="startNote" hidden>Please type your name.</p>' +
        '<button class="start" id="startBtn" type="button" style="margin-top:16px;width:100%">Start</button>' +
      '</section>'
    );
    var root = node.firstChild;
    root.querySelector('#startBtn').onclick = function () {
      var name = root.querySelector('#cashierName').value.trim();
      if (!name) {
        root.querySelector('#startNote').hidden = false;
        return;
      }
      state.name = name;
      state.unlocked = true;
      state.screen = 'steps';
      state.step = 0;
      render();
      speakStep();
    };
    return root;
  }

  function stepView() {
    var step = STEPS[state.step];
    var pct = Math.round(((state.step + 1) / STEPS.length) * 100);
    var node = el(
      '<div>' +
        '<div class="top"><span>Step ' + (state.step + 1) + ' of ' + STEPS.length + '</span>' +
        '<button class="mute" id="muteBtn" type="button">' + (state.muted ? 'Unmute' : 'Mute') + '</button></div>' +
        '<div class="bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
        '<section class="card">' +
          '<h1>' + step.title + '</h1>' +
          '<p id="stepText">' + step.text + '</p>' +
          '<div class="shot"><img src="' + step.image + '" alt="' + step.alt + '"></div>' +
          '<p class="scroll-hint" hidden>Scroll the picture to see more.</p>' +
          '<button class="replay" id="replayBtn" type="button">🔊 Replay</button>' +
        '</section>' +
        '<div class="nav">' +
          '<button class="back" id="backBtn" type="button">Back</button>' +
          '<button class="next" id="nextBtn" type="button">' + (state.step === STEPS.length - 1 ? 'Start quiz' : 'Next') + '</button>' +
        '</div>' +
      '</div>'
    );
    var root = node.firstChild;
    var shot = root.querySelector('.shot');
    var hint = root.querySelector('.scroll-hint');
    var img = shot.querySelector('img');
    function showScrollHint() {
      hint.hidden = shot.scrollHeight <= shot.clientHeight + 4;
    }
    if (img.complete) showScrollHint();
    else img.onload = showScrollHint;
    requestAnimationFrame(showScrollHint);
    root.querySelector('#muteBtn').onclick = function () {
      state.muted = !state.muted;
      if (state.muted) stopSpeech();
      else speakStep();
      render();
    };
    root.querySelector('#replayBtn').onclick = function () { speakStep(); };
    root.querySelector('#backBtn').onclick = function () {
      stopSpeech();
      if (state.step === 0) {
        state.screen = 'start';
        render();
        return;
      }
      state.step -= 1;
      render();
      speakStep();
    };
    root.querySelector('#nextBtn').onclick = function () {
      stopSpeech();
      if (state.step === STEPS.length - 1) {
        state.screen = 'quiz';
        state.quiz = 0;
        state.score = 0;
        state.picked = null;
        state.answers = [];
        render();
        speakQuiz();
        return;
      }
      state.step += 1;
      render();
      speakStep();
    };
    return root;
  }

  function quizView() {
    var item = QUIZ[state.quiz];
    var answered = state.picked !== null;
    var choices = item.choices.map(function (choice, index) {
      var cls = 'choice';
      if (answered && index === item.answer) cls += ' right';
      else if (answered && index === state.picked) cls += ' wrong';
      return '<button class="' + cls + '" type="button" data-choice="' + index + '"' + (answered ? ' disabled' : '') + '>' + choice + '</button>';
    }).join('');
    var node = el(
      '<div>' +
        '<div class="top"><span>Question ' + (state.quiz + 1) + ' of ' + QUIZ.length + '</span>' +
        '<button class="mute" id="muteBtn" type="button">' + (state.muted ? 'Unmute' : 'Mute') + '</button></div>' +
        '<div class="bar" aria-hidden="true"><span style="width:' + Math.round(((state.quiz + 1) / QUIZ.length) * 100) + '%"></span></div>' +
        '<section class="card">' +
          '<h1>' + item.q + '</h1>' +
          choices +
          (answered ? '<div class="explain">' + item.explain + '</div>' : '') +
          '<button class="replay" id="replayBtn" type="button">🔊 Replay</button>' +
        '</section>' +
        '<div class="nav">' +
          '<button class="back" id="backBtn" type="button">Back</button>' +
          '<button class="next" id="nextBtn" type="button"' + (answered ? '' : ' disabled') + '>' + (state.quiz === QUIZ.length - 1 ? 'See score' : 'Next') + '</button>' +
        '</div>' +
      '</div>'
    );
    var root = node.firstChild;
    root.querySelector('#muteBtn').onclick = function () {
      state.muted = !state.muted;
      if (state.muted) stopSpeech();
      else speakQuiz();
      render();
    };
    root.querySelector('#replayBtn').onclick = function () { speakQuiz(); };
    Array.prototype.forEach.call(root.querySelectorAll('[data-choice]'), function (btn) {
      btn.onclick = function () {
        if (state.picked !== null) return;
        state.picked = Number(btn.getAttribute('data-choice'));
        state.answers[state.quiz] = state.picked;
        state.score = quizScore();
        render();
        speak(item.explain);
      };
    });
    root.querySelector('#backBtn').onclick = function () {
      stopSpeech();
      if (state.quiz === 0) {
        state.screen = 'steps';
        state.step = STEPS.length - 1;
        state.picked = null;
        render();
        speakStep();
        return;
      }
      state.quiz -= 1;
      state.picked = state.answers[state.quiz] == null ? null : state.answers[state.quiz];
      render();
      speakQuiz();
    };
    root.querySelector('#nextBtn').onclick = function () {
      if (state.picked === null) return;
      stopSpeech();
      if (state.quiz === QUIZ.length - 1) {
        state.screen = 'score';
        render();
        speak(scoreLine());
        return;
      }
      state.quiz += 1;
      state.picked = state.answers[state.quiz] == null ? null : state.answers[state.quiz];
      render();
      speakQuiz();
    };
    return root;
  }

  function scoreLine() {
    var passed = state.score >= 10;
    return state.name + ', you scored ' + state.score + ' out of 12. ' + (passed ? 'You passed.' : 'Please review the steps and try again.');
  }

  function scoreView() {
    var passed = state.score >= 10;
    var node = el(
      '<section class="card">' +
        '<h1>Training score</h1>' +
        '<p class="note" id="scoreName">' + state.name + '</p>' +
        '<p class="score" id="scoreLine">You scored ' + state.score + '/12</p>' +
        '<p class="' + (passed ? 'pass' : 'fail') + '">' + (passed ? 'Passed. You got 10 or more.' : 'Not yet. You need 10 or more to pass.') + '</p>' +
        '<p>Take a screenshot of this screen for your manager. Scores stay on this phone and are not sent anywhere.</p>' +
        '<button class="start" id="retakeBtn" type="button" style="width:100%">Retake</button>' +
        '<button class="ghost" id="reviewBtn" type="button" style="width:100%">Review the steps</button>' +
      '</section>'
    );
    var root = node.firstChild;
    root.querySelector('#retakeBtn').onclick = function () {
      stopSpeech();
      state.screen = 'quiz';
      state.quiz = 0;
      state.score = 0;
      state.picked = null;
      state.answers = [];
      render();
      speakQuiz();
    };
    root.querySelector('#reviewBtn').onclick = function () {
      stopSpeech();
      state.screen = 'steps';
      state.step = 0;
      render();
      speakStep();
    };
    return root;
  }

  function speakStep() {
    var step = STEPS[state.step];
    speak(step.title + '. ' + step.text);
  }

  function speakQuiz() {
    speak(QUIZ[state.quiz].q);
  }

  window.TrainingApp = { STEPS: STEPS, QUIZ: QUIZ, state: state };
  render();
})();
