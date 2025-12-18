import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { strategy, timeframe } = body;

    if (!strategy || !timeframe) {
      return NextResponse.json(
        { error: 'Strategy and timeframe are required' },
        { status: 400 }
      );
    }

    // Map frontend strategy names to backend keys
    const strategyMap: { [key: string]: string } = {
      'Bollinger Bands': 'Bollinger_Bands',
      'RSI': 'RSI',
      'Moving Average': 'Moving_Average'
    };

    const backendStrategy = strategyMap[strategy] || strategy;

    // Map frontend timeframe to backend format
    const timeframeMap: { [key: string]: string } = {
      '1h': '1h',
      '4h': '4h',
      '1d': '1d',
      '1 Hour': '1h',
      '4 Hours': '4h',
      '1 Day': '1d'
    };

    const backendTimeframe = timeframeMap[timeframe] || timeframe;

    const scriptPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Frontend-API',
      'run_backtest.py'
    );

    // Spawn Python process
    const pythonProcess = spawn('python3', [
      scriptPath,
      backendStrategy,
      backendTimeframe
    ]);

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    await new Promise<void>((resolve, reject) => {
      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Python script exited with code ${code}: ${stderr || stdout}`));
          return;
        }
        resolve();
      });

      pythonProcess.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });
    });

    // Clean stdout before parsing (remove any non-JSON output)
    const jsonStart = stdout.indexOf('{');
    const jsonEnd = stdout.lastIndexOf('}');
    let jsonString = stdout;
    
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      jsonString = stdout.substring(jsonStart, jsonEnd + 1);
    }

    // Parse JSON output
    let result;
    try {
      result = JSON.parse(jsonString);
    } catch {
      // If JSON parsing fails, try to extract error message
      const errorMatch = stdout.match(/"error":\s*"([^"]+)"/);
      const errorMsg = errorMatch ? errorMatch[1] : `Invalid JSON response: ${stdout.substring(0, 200)}`;
      throw new Error(errorMsg);
    }

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to run backtest' },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to run backtest: ${errorMessage}` },
      { status: 500 }
    );
  }
}

