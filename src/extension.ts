// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as path from 'path';

// Load the native function mapping
const jassdocMap: Record<string, { file: string; line: number }> = require('./data/jassdoc-map.json');

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "wc3-lua-natives" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('wc3-lua-natives.helloWorld', () => {
		// The code you place here will be executed every time your command is executed
		// Display a message box to the user
		vscode.window.showInformationMessage('Hello World from wc3-lua-natives!');
	});

	// Helper function to navigate to a native definition
	async function navigateToNative(nativeName: string) {
		const mapping = jassdocMap[nativeName];
		if (!mapping) {
			vscode.window.showErrorMessage(`Native function '${nativeName}' not found in documentation.`);
			return;
		}

		// Construct absolute path
		const docPath = path.join(context.extensionPath, mapping.file);
		const uri = vscode.Uri.file(docPath);

		try {
			// Open the document
			const document = await vscode.workspace.openTextDocument(uri);
			const editor = await vscode.window.showTextDocument(document);

			// Navigate to the specific line (line numbers are 1-indexed in the map, 0-indexed in VS Code)
			const position = new vscode.Position(mapping.line - 1, 0);
			editor.selection = new vscode.Selection(position, position);
			editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
		} catch (error) {
			vscode.window.showErrorMessage(`Failed to open ${mapping.file}: ${error}`);
		}
	}

	// Command to navigate to a native function definition (with input prompt)
	const goToNative = vscode.commands.registerCommand('wc3-lua-natives.goToNative', async (nativeName?: string) => {
		// If no name provided, ask the user
		if (!nativeName) {
			nativeName = await vscode.window.showInputBox({
				prompt: 'Enter native function name',
				placeHolder: 'e.g., ConvertRace'
			});
		}

		if (!nativeName) {
			return;
		}

		await navigateToNative(nativeName);
	});

	// Command to navigate to native under cursor
	const goToNativeUnderCursor = vscode.commands.registerCommand('wc3-lua-natives.goToNativeUnderCursor', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			return;
		}

		const document = editor.document;
		const position = editor.selection.active;
		const wordRange = document.getWordRangeAtPosition(position);

		if (!wordRange) {
			vscode.window.showWarningMessage('No word under cursor');
			return;
		}

		const word = document.getText(wordRange);
		await navigateToNative(word);
	});

	context.subscriptions.push(disposable, goToNative, goToNativeUnderCursor);
}

// This method is called when your extension is deactivated
export function deactivate() {}
