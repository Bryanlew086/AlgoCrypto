import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import { readFileSync, writeFileSync } from 'fs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Step 1: First compare activated strategies to find the best one
    const body = await request.json();
    const { activatedStrategies } = body;

    if (!activatedStrategies || !Array.isArray(activatedStrategies) || activatedStrategies.length === 0) {
      return NextResponse.json(
        { error: 'No activated strategies found. Please activate at least one strategy first.' },
        { status: 400 }
      );
    }

    // Map frontend strategy names to backend keys
    const strategyMap: { [key: string]: string } = {
      'Bollinger Bands': 'Bollinger_Bands',
      'RSI': 'RSI',
      'Moving Average': 'Moving_Average'
    };

    const backendStrategies = activatedStrategies.map((s: string) => strategyMap[s] || s);

    // Call compare_and_activate_strategies.py to find the best strategy
    const compareScriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'compare_and_activate_strategies.py'
    );

    let compareStdout = '';
    let compareStderr = '';
    let bestStrategy: string = 'Unknown';

    const compareProcess = spawn('python3', [
      compareScriptPath,
      ...backendStrategies
    ], {
      cwd: path.join(process.cwd(), '..')
    });

    compareProcess.stdout.on('data', (data) => {
      compareStdout += data.toString();
    });

    compareProcess.stderr.on('data', (data) => {
      compareStderr += data.toString();
    });

    await new Promise<void>((resolve, reject) => {
      compareProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Strategy comparison failed: ${compareStderr || compareStdout}`));
          return;
        }
        
        // Parse JSON output from the Python script
        try {
          // Extract JSON from stdout (handle any extra output)
          const jsonStart = compareStdout.indexOf('{');
          const jsonEnd = compareStdout.lastIndexOf('}');
          if (jsonStart !== -1 && jsonEnd !== -1) {
            const jsonString = compareStdout.substring(jsonStart, jsonEnd + 1);
            const result = JSON.parse(jsonString);
            
            if (result.success && result.bestStrategyKey) {
              // Use bestStrategyKey (backend key) for mapping
              bestStrategy = result.bestStrategyKey;
            } else if (result.success && result.bestStrategy) {
              // Fallback to bestStrategy (display name)
              bestStrategy = result.bestStrategy;
            } else if (result.error) {
              console.error('Strategy comparison error:', result.error);
              reject(new Error(`Strategy comparison failed: ${result.error}`));
              return;
            }
          } else {
            console.warn('No JSON found in comparison output:', compareStdout);
          }
        } catch (parseError) {
          console.error('Error parsing comparison output:', parseError);
          console.error('Raw output:', compareStdout);
          // Don't fail, just use 'Unknown' as fallback
        }
        
        resolve();
      });

      compareProcess.on('error', (error) => {
        reject(new Error(`Failed to start comparison process: ${error.message}`));
      });
    });

    // Step 2: Start the live trading bot
    const tradingScriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Connection',
      'trading_implementation.py'
    );

    // Start the bot in the background with --live flag
    // The bot will read from trading_config.json (which was just updated by compare_and_activate)
    const botProcess = spawn('python3', [
      tradingScriptPath,
      '--live'
    ], {
      cwd: path.join(process.cwd(), '..'),
      detached: true, // Detach from parent process
      stdio: 'ignore' // Ignore stdio so the process can run in background
    });

    // Unref to allow the parent process to exit independently
    botProcess.unref();

    // Update trading_config.json to set enabled: true
    try {
      const configPath = path.join(
        process.cwd(),
        '..',
        'Backend',
        'Connection',
        'trading_config.json'
      );
      const configContent = readFileSync(configPath, 'utf-8');
      const config = JSON.parse(configContent);
      config.enabled = true;
      config.last_updated = new Date().toISOString();
      writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error updating trading config:', error);
      // Don't fail the request if config update fails
    }

    // Map backend strategy names to frontend names
    const strategyNameMap: { [key: string]: string } = {
      'Bollinger_Bands': 'Bollinger Bands',
      'RSI': 'RSI',
      'Moving_Average': 'Moving Average'
    };
    
    const displayStrategy = strategyNameMap[bestStrategy] || bestStrategy || 'Selected from activated strategies';

    return NextResponse.json({
      success: true,
      message: 'Trading bot started successfully!',
      bestStrategy: displayStrategy,
      steps: [
        { step: 1, message: 'Comparing activated strategies...', completed: true },
        { step: 2, message: `Best strategy selected: ${displayStrategy}`, completed: true },
        { step: 3, message: 'Starting trading bot...', completed: true },
        { step: 4, message: 'Trading bot is now active and monitoring for signals', completed: true }
      ]
    });

  } catch (error) {
    console.error('Error starting trading bot:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to start trading bot';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

