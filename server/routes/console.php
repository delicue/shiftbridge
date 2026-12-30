<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('shiftbridge:backup')->dailyAt('02:15');
