// Generated automatically with "fut". Do not edit.

export const RegexOptions = {
	NONE : 0,
	IGNORE_CASE : 1,
	MULTILINE : 2,
	SINGLELINE : 16
}

export class FuParserHost
{
	program;

	getResources()
	{
		return this.program.resources;
	}

	reportStatementError(statement, message)
	{
		let line = this.program.getLine(statement.loc);
		let column = statement.loc - this.program.lineLocs[line];
		let file = this.program.getSourceFile(line);
		this.reportError(file.filename, line - file.line, column, column + statement.getLocLength(), message);
	}
}

export const FuToken = {
	END_OF_FILE : 0,
	ID : 1,
	LITERAL_LONG : 2,
	LITERAL_HEX : 3,
	LITERAL_DOUBLE : 4,
	LITERAL_CHAR : 5,
	LITERAL_STRING : 6,
	INTERPOLATED_STRING : 7,
	SEMICOLON : 8,
	DOT : 9,
	COMMA : 10,
	LEFT_PARENTHESIS : 11,
	RIGHT_PARENTHESIS : 12,
	LEFT_BRACKET : 13,
	RIGHT_BRACKET : 14,
	LEFT_BRACE : 15,
	RIGHT_BRACE : 16,
	PLUS : 17,
	MINUS : 18,
	ASTERISK : 19,
	SLASH : 20,
	MOD : 21,
	AND : 22,
	OR : 23,
	XOR : 24,
	TILDE : 25,
	SHIFT_LEFT : 26,
	SHIFT_RIGHT : 27,
	EQUAL : 28,
	NOT_EQUAL : 29,
	LESS : 30,
	LESS_OR_EQUAL : 31,
	GREATER : 32,
	GREATER_OR_EQUAL : 33,
	RIGHT_ANGLE : 34,
	COND_AND : 35,
	COND_OR : 36,
	EXCLAMATION_MARK : 37,
	HASH : 38,
	ASSIGN : 39,
	ADD_ASSIGN : 40,
	SUB_ASSIGN : 41,
	MUL_ASSIGN : 42,
	DIV_ASSIGN : 43,
	MOD_ASSIGN : 44,
	AND_ASSIGN : 45,
	OR_ASSIGN : 46,
	XOR_ASSIGN : 47,
	SHIFT_LEFT_ASSIGN : 48,
	SHIFT_RIGHT_ASSIGN : 49,
	INCREMENT : 50,
	DECREMENT : 51,
	QUESTION_MARK : 52,
	COLON : 53,
	FAT_ARROW : 54,
	DOC_REGULAR : 55,
	DOC_BULLET : 56,
	DOC_BLANK : 57,
	ABSTRACT : 58,
	ASSERT : 59,
	BREAK : 60,
	CASE : 61,
	CLASS : 62,
	CONST : 63,
	CONTINUE : 64,
	DEFAULT : 65,
	DO : 66,
	ELSE : 67,
	ENUM : 68,
	FALSE : 69,
	FOR : 70,
	FOREACH : 71,
	IF : 72,
	IN : 73,
	INTERNAL : 74,
	IS : 75,
	LOCK_ : 76,
	NATIVE : 77,
	NEW : 78,
	NULL : 79,
	OVERRIDE : 80,
	PROTECTED : 81,
	PUBLIC : 82,
	RESOURCE : 83,
	RETURN : 84,
	SEALED : 85,
	STATIC : 86,
	SWITCH : 87,
	THROW : 88,
	THROWS : 89,
	TRUE : 90,
	VIRTUAL : 91,
	VOID : 92,
	WHEN : 93,
	WHILE : 94,
	END_OF_LINE : 95,
	PRE_UNKNOWN : 96,
	PRE_IF : 97,
	PRE_EL_IF : 98,
	PRE_ELSE : 99,
	PRE_END_IF : 100
}

const FuPreState = {
	NOT_YET : 0,
	ALREADY : 1,
	ALREADY_ELSE : 2
}

export class FuLexer
{
	input;
	#inputLength;
	#nextOffset;
	charOffset;
	#nextChar;
	host;
	loc = 0;
	tokenLoc;
	lexemeOffset;
	currentToken;
	longValue;
	stringValue;
	#preSymbols = new Set();
	#atLineStart = true;
	#lineMode = false;
	#skippingUnmet = false;
	parsingTypeArg = false;
	parsingNative = false;
	#preElseStack = [];

	setHost(host)
	{
		this.host = host;
	}

	addPreSymbol(symbol)
	{
		this.#preSymbols.add(symbol);
	}

	open(filename, input, inputLength)
	{
		this.input = input;
		this.#inputLength = inputLength;
		this.#nextOffset = 0;
		this.host.program.sourceFiles.push(new FuSourceFile());
		this.host.program.sourceFiles.at(-1).filename = filename;
		this.host.program.sourceFiles.at(-1).line = this.host.program.lineLocs.length;
		this.host.program.lineLocs.push(this.loc);
		this.#fillNextChar();
		if (this.#nextChar == 0xfeff)
			this.#fillNextChar();
		this.nextToken();
	}

	reportError(message)
	{
		let file = this.host.program.sourceFiles.at(-1);
		let line = this.host.program.lineLocs.length - file.line - 1;
		let lineLoc = this.host.program.lineLocs.at(-1);
		this.host.reportError(file.filename, line, this.tokenLoc - lineLoc, this.loc - lineLoc, message);
	}

	#readByte()
	{
		if (this.#nextOffset >= this.#inputLength)
			return -1;
		return this.input[this.#nextOffset++];
	}

	#readContinuationByte(hi)
	{
		let b = this.#readByte();
		if (hi != 0xfffd) {
			if (b >= 0x80 && b <= 0xbf)
				return (hi << 6) + b - 0x80;
			this.reportError("Invalid UTF-8");
		}
		return 0xfffd;
	}

	#fillNextChar()
	{
		this.charOffset = this.#nextOffset;
		let b = this.#readByte();
		if (b >= 0x80) {
			if (b < 0xc2 || b > 0xf4) {
				this.reportError("Invalid UTF-8");
				b = 0xfffd;
			}
			else if (b < 0xe0)
				b = this.#readContinuationByte(b - 0xc0);
			else if (b < 0xf0) {
				b = this.#readContinuationByte(b - 0xe0);
				b = this.#readContinuationByte(b);
			}
			else {
				b = this.#readContinuationByte(b - 0xf0);
				b = this.#readContinuationByte(b);
				b = this.#readContinuationByte(b);
			}
		}
		this.#nextChar = b;
	}

	peekChar()
	{
		return this.#nextChar;
	}

	static isLetterOrDigit(c)
	{
		if (c >= 97 && c <= 122)
			return true;
		if (c >= 65 && c <= 90)
			return true;
		if (c >= 48 && c <= 57)
			return true;
		return c == 95;
	}

	readChar()
	{
		let c = this.#nextChar;
		switch (c) {
		case 9:
		case 32:
			this.loc++;
			break;
		case 10:
			this.host.program.lineLocs.push(this.loc);
			this.#atLineStart = true;
			break;
		default:
			this.loc += c < 0x10000 ? 1 : 2;
			this.#atLineStart = false;
			break;
		}
		this.#fillNextChar();
		return c;
	}

	#eatChar(c)
	{
		if (this.peekChar() == c) {
			this.readChar();
			return true;
		}
		return false;
	}

	#skipWhitespace()
	{
		while (this.peekChar() == 9 || this.peekChar() == 32 || this.peekChar() == 13)
			this.readChar();
	}

	#readIntegerLiteral(bits)
	{
		let invalidDigit = false;
		let tooBig = false;
		let needDigit = true;
		for (let i = 0n;; this.readChar()) {
			let c = this.peekChar();
			if (c >= 48 && c <= 57)
				c -= 48;
			else if (c >= 65 && c <= 90)
				c -= 55;
			else if (c >= 97 && c <= 122)
				c -= 87;
			else if (c == 95) {
				needDigit = true;
				continue;
			}
			else {
				this.longValue = i;
				if (invalidDigit || needDigit)
					this.reportError("Invalid integer");
				else if (tooBig)
					this.reportError("Integer too big");
				return FuToken.LITERAL_HEX;
			}
			if (c >= 1 << bits)
				invalidDigit = true;
			else if (i >> BigInt(64 - bits) != 0)
				tooBig = true;
			else
				i = (i << BigInt(bits)) + BigInt(c);
			needDigit = false;
		}
	}

	#readFloatLiteral(needDigit)
	{
		let underscoreE = false;
		let exponent = false;
		for (;;) {
			let c = this.peekChar();
			switch (c) {
			case 48:
			case 49:
			case 50:
			case 51:
			case 52:
			case 53:
			case 54:
			case 55:
			case 56:
			case 57:
				this.readChar();
				needDigit = false;
				break;
			case 69:
			case 101:
				if (exponent) {
					this.reportError("Invalid floating-point number");
					return FuToken.LITERAL_DOUBLE;
				}
				if (needDigit)
					underscoreE = true;
				this.readChar();
				c = this.peekChar();
				if (c == 43 || c == 45)
					this.readChar();
				exponent = true;
				needDigit = true;
				break;
			case 95:
				this.readChar();
				needDigit = true;
				break;
			default:
				if (underscoreE || needDigit || (c >= 65 && c <= 90) || (c >= 97 && c <= 122))
					this.reportError("Invalid floating-point number");
				return FuToken.LITERAL_DOUBLE;
			}
		}
	}

	#readNumberLiteral(i)
	{
		let leadingZero = false;
		let tooBig = false;
		for (let needDigit = false;; this.readChar()) {
			let c = this.peekChar();
			switch (c) {
			case 48:
			case 49:
			case 50:
			case 51:
			case 52:
			case 53:
			case 54:
			case 55:
			case 56:
			case 57:
				c -= 48;
				break;
			case 46:
				this.readChar();
				return this.#readFloatLiteral(true);
			case 101:
			case 69:
				return this.#readFloatLiteral(needDigit);
			case 95:
				needDigit = true;
				continue;
			default:
				this.longValue = i;
				if (leadingZero)
					this.reportError("Leading zeros are not permitted, octal numbers must begin with 0o");
				if (needDigit || (c >= 65 && c <= 90) || (c >= 97 && c <= 122))
					this.reportError("Invalid integer");
				else if (tooBig)
					this.reportError("Integer too big");
				return FuToken.LITERAL_LONG;
			}
			if (i == 0)
				leadingZero = true;
			if (i > (c < 8 ? 922337203685477580n : 922337203685477579n))
				tooBig = true;
			else
				i = 10n * i + BigInt(c);
			needDigit = false;
		}
	}

	static getEscapedChar(c)
	{
		switch (c) {
		case 34:
			return 34;
		case 39:
			return 39;
		case 92:
			return 92;
		case 110:
			return 10;
		case 114:
			return 13;
		case 116:
			return 9;
		default:
			return -1;
		}
	}

	#readCharLiteral()
	{
		let c = this.readChar();
		if (c < 32) {
			this.reportError("Invalid character in literal");
			return 0xfffd;
		}
		if (c != 92)
			return c;
		c = FuLexer.getEscapedChar(this.readChar());
		if (c < 0) {
			this.reportError("Unknown escape sequence");
			return 0xfffd;
		}
		return c;
	}

	readString(interpolated)
	{
		for (let offset = this.charOffset;;) {
			switch (this.peekChar()) {
			case -1:
				this.reportError("Unterminated string literal");
				return FuToken.END_OF_FILE;
			case 10:
				this.reportError("Unterminated string literal");
				this.stringValue = "";
				return FuToken.LITERAL_STRING;
			case 34:
				{
					let endOffset = this.charOffset;
					this.readChar();
					this.stringValue = new TextDecoder().decode(this.input.subarray(offset, offset + endOffset - offset));
					if (interpolated)
						this.stringValue = this.stringValue.replaceAll("{{", "{").replaceAll("}}", "}");
				}
				return FuToken.LITERAL_STRING;
			case 123:
				if (interpolated) {
					let endOffset = this.charOffset;
					this.readChar();
					if (this.#eatChar(123))
						break;
					this.stringValue = new TextDecoder().decode(this.input.subarray(offset, offset + endOffset - offset)).replaceAll("{{", "{").replaceAll("}}", "}");
					return FuToken.INTERPOLATED_STRING;
				}
				this.readChar();
				break;
			case 125:
				this.readChar();
				if (interpolated && !this.#eatChar(125))
					this.reportError("'}' must be escaped by doubling");
				break;
			default:
				this.#readCharLiteral();
				break;
			}
		}
	}

	#endWord(c)
	{
		return this.#eatChar(c) && !FuLexer.isLetterOrDigit(this.peekChar());
	}

	getLexeme()
	{
		return new TextDecoder().decode(this.input.subarray(this.lexemeOffset, this.lexemeOffset + this.charOffset - this.lexemeOffset));
	}

	#readPreToken()
	{
		for (;;) {
			let atLineStart = this.#atLineStart;
			this.tokenLoc = this.loc;
			this.lexemeOffset = this.charOffset;
			let c = this.readChar();
			switch (c) {
			case -1:
				return FuToken.END_OF_FILE;
			case 9:
			case 13:
			case 32:
				break;
			case 10:
				if (this.#lineMode)
					return FuToken.END_OF_LINE;
				break;
			case 35:
				if (!atLineStart)
					return FuToken.HASH;
				switch (this.peekChar()) {
				case 105:
					this.readChar();
					return this.#endWord(102) ? FuToken.PRE_IF : FuToken.PRE_UNKNOWN;
				case 101:
					this.readChar();
					switch (this.peekChar()) {
					case 108:
						this.readChar();
						switch (this.peekChar()) {
						case 105:
							this.readChar();
							return this.#endWord(102) ? FuToken.PRE_EL_IF : FuToken.PRE_UNKNOWN;
						case 115:
							this.readChar();
							return this.#endWord(101) ? FuToken.PRE_ELSE : FuToken.PRE_UNKNOWN;
						default:
							return FuToken.PRE_UNKNOWN;
						}
					case 110:
						this.readChar();
						return this.#eatChar(100) && this.#eatChar(105) && this.#endWord(102) ? FuToken.PRE_END_IF : FuToken.PRE_UNKNOWN;
					default:
						return FuToken.PRE_UNKNOWN;
					}
				default:
					return FuToken.PRE_UNKNOWN;
				}
			case 59:
				return FuToken.SEMICOLON;
			case 46:
				if (this.peekChar() == 46)
					this.reportError("Range types have been removed - replace with byte/sbyte/short/ushort/int/uint");
				return FuToken.DOT;
			case 44:
				return FuToken.COMMA;
			case 40:
				return FuToken.LEFT_PARENTHESIS;
			case 41:
				return FuToken.RIGHT_PARENTHESIS;
			case 91:
				return FuToken.LEFT_BRACKET;
			case 93:
				return FuToken.RIGHT_BRACKET;
			case 123:
				return FuToken.LEFT_BRACE;
			case 125:
				return FuToken.RIGHT_BRACE;
			case 126:
				return FuToken.TILDE;
			case 63:
				return FuToken.QUESTION_MARK;
			case 58:
				return FuToken.COLON;
			case 43:
				if (this.#eatChar(43))
					return FuToken.INCREMENT;
				if (this.#eatChar(61))
					return FuToken.ADD_ASSIGN;
				return FuToken.PLUS;
			case 45:
				if (this.#eatChar(45))
					return FuToken.DECREMENT;
				if (this.#eatChar(61))
					return FuToken.SUB_ASSIGN;
				return FuToken.MINUS;
			case 42:
				if (this.#eatChar(61))
					return FuToken.MUL_ASSIGN;
				return FuToken.ASTERISK;
			case 47:
				if (this.#eatChar(47)) {
					c = this.readChar();
					if (c == 47 && !this.#skippingUnmet && !this.parsingNative) {
						this.#skipWhitespace();
						switch (this.peekChar()) {
						case 10:
							return FuToken.DOC_BLANK;
						case 42:
							this.readChar();
							this.#skipWhitespace();
							return FuToken.DOC_BULLET;
						default:
							return FuToken.DOC_REGULAR;
						}
					}
					while (c != 10 && c >= 0)
						c = this.readChar();
					if (c == 10 && this.#lineMode)
						return FuToken.END_OF_LINE;
					break;
				}
				if (this.#eatChar(42)) {
					let startLine = this.host.program.lineLocs.length;
					do {
						c = this.readChar();
						if (c < 0) {
							this.reportError(`Unterminated multi-line comment, started in line ${startLine}`);
							return FuToken.END_OF_FILE;
						}
					}
					while (c != 42 || this.peekChar() != 47);
					this.readChar();
					break;
				}
				if (this.#eatChar(61))
					return FuToken.DIV_ASSIGN;
				return FuToken.SLASH;
			case 37:
				if (this.#eatChar(61))
					return FuToken.MOD_ASSIGN;
				return FuToken.MOD;
			case 38:
				if (this.#eatChar(38))
					return FuToken.COND_AND;
				if (this.#eatChar(61))
					return FuToken.AND_ASSIGN;
				return FuToken.AND;
			case 124:
				if (this.#eatChar(124))
					return FuToken.COND_OR;
				if (this.#eatChar(61))
					return FuToken.OR_ASSIGN;
				return FuToken.OR;
			case 94:
				if (this.#eatChar(61))
					return FuToken.XOR_ASSIGN;
				return FuToken.XOR;
			case 61:
				if (this.#eatChar(61))
					return FuToken.EQUAL;
				if (this.#eatChar(62))
					return FuToken.FAT_ARROW;
				return FuToken.ASSIGN;
			case 33:
				if (this.#eatChar(61))
					return FuToken.NOT_EQUAL;
				return FuToken.EXCLAMATION_MARK;
			case 60:
				if (this.#eatChar(60)) {
					if (this.#eatChar(61))
						return FuToken.SHIFT_LEFT_ASSIGN;
					return FuToken.SHIFT_LEFT;
				}
				if (this.#eatChar(61))
					return FuToken.LESS_OR_EQUAL;
				return FuToken.LESS;
			case 62:
				if (this.parsingTypeArg)
					return FuToken.RIGHT_ANGLE;
				if (this.#eatChar(62)) {
					if (this.#eatChar(61))
						return FuToken.SHIFT_RIGHT_ASSIGN;
					return FuToken.SHIFT_RIGHT;
				}
				if (this.#eatChar(61))
					return FuToken.GREATER_OR_EQUAL;
				return FuToken.GREATER;
			case 39:
				if (this.peekChar() == 39) {
					this.reportError("Empty character literal");
					this.longValue = 0n;
				}
				else
					this.longValue = BigInt(this.#readCharLiteral());
				if (!this.#eatChar(39))
					this.reportError("Unterminated character literal");
				return FuToken.LITERAL_CHAR;
			case 34:
				return this.readString(false);
			case 36:
				if (this.#skippingUnmet || this.parsingNative)
					return FuToken.INTERPOLATED_STRING;
				if (this.#eatChar(34))
					return this.readString(true);
				this.reportError("Expected interpolated string");
				break;
			case 48:
				switch (this.peekChar()) {
				case 66:
				case 98:
					this.readChar();
					return this.#readIntegerLiteral(1);
				case 79:
				case 111:
					this.readChar();
					return this.#readIntegerLiteral(3);
				case 88:
				case 120:
					this.readChar();
					return this.#readIntegerLiteral(4);
				default:
					return this.#readNumberLiteral(0n);
				}
			case 49:
			case 50:
			case 51:
			case 52:
			case 53:
			case 54:
			case 55:
			case 56:
			case 57:
				return this.#readNumberLiteral(BigInt(c - 48));
			default:
				if (!FuLexer.isLetterOrDigit(c)) {
					this.reportError("Invalid character");
					continue;
				}
				while (FuLexer.isLetterOrDigit(this.peekChar()))
					this.readChar();
				this.stringValue = this.getLexeme();
				switch (this.stringValue) {
				case "abstract":
					return FuToken.ABSTRACT;
				case "assert":
					return FuToken.ASSERT;
				case "break":
					return FuToken.BREAK;
				case "case":
					return FuToken.CASE;
				case "class":
					return FuToken.CLASS;
				case "const":
					return FuToken.CONST;
				case "continue":
					return FuToken.CONTINUE;
				case "default":
					return FuToken.DEFAULT;
				case "do":
					return FuToken.DO;
				case "else":
					return FuToken.ELSE;
				case "enum":
					return FuToken.ENUM;
				case "false":
					return FuToken.FALSE;
				case "for":
					return FuToken.FOR;
				case "foreach":
					return FuToken.FOREACH;
				case "if":
					return FuToken.IF;
				case "in":
					return FuToken.IN;
				case "internal":
					return FuToken.INTERNAL;
				case "is":
					return FuToken.IS;
				case "lock":
					return FuToken.LOCK_;
				case "native":
					return FuToken.NATIVE;
				case "new":
					return FuToken.NEW;
				case "null":
					return FuToken.NULL;
				case "override":
					return FuToken.OVERRIDE;
				case "protected":
					return FuToken.PROTECTED;
				case "public":
					return FuToken.PUBLIC;
				case "resource":
					return FuToken.RESOURCE;
				case "return":
					return FuToken.RETURN;
				case "sealed":
					return FuToken.SEALED;
				case "static":
					return FuToken.STATIC;
				case "switch":
					return FuToken.SWITCH;
				case "throw":
					return FuToken.THROW;
				case "throws":
					return FuToken.THROWS;
				case "true":
					return FuToken.TRUE;
				case "virtual":
					return FuToken.VIRTUAL;
				case "void":
					return FuToken.VOID;
				case "when":
					return FuToken.WHEN;
				case "while":
					return FuToken.WHILE;
				default:
					return FuToken.ID;
				}
			}
		}
	}

	#nextPreToken()
	{
		this.currentToken = this.#readPreToken();
	}

	see(token)
	{
		return this.currentToken == token;
	}

	static tokenToString(token)
	{
		switch (token) {
		case FuToken.END_OF_FILE:
			return "end-of-file";
		case FuToken.ID:
			return "identifier";
		case FuToken.LITERAL_LONG:
			return "integer constant";
		case FuToken.LITERAL_DOUBLE:
			return "floating-point constant";
		case FuToken.LITERAL_CHAR:
			return "character constant";
		case FuToken.LITERAL_STRING:
			return "string constant";
		case FuToken.INTERPOLATED_STRING:
			return "interpolated string";
		case FuToken.SEMICOLON:
			return "';'";
		case FuToken.DOT:
			return "'.'";
		case FuToken.COMMA:
			return "','";
		case FuToken.LEFT_PARENTHESIS:
			return "'('";
		case FuToken.RIGHT_PARENTHESIS:
			return "')'";
		case FuToken.LEFT_BRACKET:
			return "'['";
		case FuToken.RIGHT_BRACKET:
			return "']'";
		case FuToken.LEFT_BRACE:
			return "'{'";
		case FuToken.RIGHT_BRACE:
			return "'}'";
		case FuToken.PLUS:
			return "'+'";
		case FuToken.MINUS:
			return "'-'";
		case FuToken.ASTERISK:
			return "'*'";
		case FuToken.SLASH:
			return "'/'";
		case FuToken.MOD:
			return "'%'";
		case FuToken.AND:
			return "'&'";
		case FuToken.OR:
			return "'|'";
		case FuToken.XOR:
			return "'^'";
		case FuToken.TILDE:
			return "'~'";
		case FuToken.SHIFT_LEFT:
			return "'<<'";
		case FuToken.SHIFT_RIGHT:
			return "'>>'";
		case FuToken.EQUAL:
			return "'=='";
		case FuToken.NOT_EQUAL:
			return "'!='";
		case FuToken.LESS:
			return "'<'";
		case FuToken.LESS_OR_EQUAL:
			return "'<='";
		case FuToken.GREATER:
			return "'>'";
		case FuToken.GREATER_OR_EQUAL:
			return "'>='";
		case FuToken.RIGHT_ANGLE:
			return "'>'";
		case FuToken.COND_AND:
			return "'&&'";
		case FuToken.COND_OR:
			return "'||'";
		case FuToken.EXCLAMATION_MARK:
			return "'!'";
		case FuToken.HASH:
			return "'#'";
		case FuToken.ASSIGN:
			return "'='";
		case FuToken.ADD_ASSIGN:
			return "'+='";
		case FuToken.SUB_ASSIGN:
			return "'-='";
		case FuToken.MUL_ASSIGN:
			return "'*='";
		case FuToken.DIV_ASSIGN:
			return "'/='";
		case FuToken.MOD_ASSIGN:
			return "'%='";
		case FuToken.AND_ASSIGN:
			return "'&='";
		case FuToken.OR_ASSIGN:
			return "'|='";
		case FuToken.XOR_ASSIGN:
			return "'^='";
		case FuToken.SHIFT_LEFT_ASSIGN:
			return "'<<='";
		case FuToken.SHIFT_RIGHT_ASSIGN:
			return "'>>='";
		case FuToken.INCREMENT:
			return "'++'";
		case FuToken.DECREMENT:
			return "'--'";
		case FuToken.QUESTION_MARK:
			return "'?'";
		case FuToken.COLON:
			return "':'";
		case FuToken.FAT_ARROW:
			return "'=>'";
		case FuToken.DOC_REGULAR:
		case FuToken.DOC_BULLET:
		case FuToken.DOC_BLANK:
			return "'///'";
		case FuToken.ABSTRACT:
			return "'abstract'";
		case FuToken.ASSERT:
			return "'assert'";
		case FuToken.BREAK:
			return "'break'";
		case FuToken.CASE:
			return "'case'";
		case FuToken.CLASS:
			return "'class'";
		case FuToken.CONST:
			return "'const'";
		case FuToken.CONTINUE:
			return "'continue'";
		case FuToken.DEFAULT:
			return "'default'";
		case FuToken.DO:
			return "'do'";
		case FuToken.ELSE:
			return "'else'";
		case FuToken.ENUM:
			return "'enum'";
		case FuToken.FALSE:
			return "'false'";
		case FuToken.FOR:
			return "'for'";
		case FuToken.FOREACH:
			return "'foreach'";
		case FuToken.IF:
			return "'if'";
		case FuToken.IN:
			return "'in'";
		case FuToken.INTERNAL:
			return "'internal'";
		case FuToken.IS:
			return "'is'";
		case FuToken.LOCK_:
			return "'lock'";
		case FuToken.NATIVE:
			return "'native'";
		case FuToken.NEW:
			return "'new'";
		case FuToken.NULL:
			return "'null'";
		case FuToken.OVERRIDE:
			return "'override'";
		case FuToken.PROTECTED:
			return "'protected'";
		case FuToken.PUBLIC:
			return "'public'";
		case FuToken.RESOURCE:
			return "'resource'";
		case FuToken.RETURN:
			return "'return'";
		case FuToken.SEALED:
			return "'sealed'";
		case FuToken.STATIC:
			return "'static'";
		case FuToken.SWITCH:
			return "'switch'";
		case FuToken.THROW:
			return "'throw'";
		case FuToken.THROWS:
			return "'throws'";
		case FuToken.TRUE:
			return "'true'";
		case FuToken.VIRTUAL:
			return "'virtual'";
		case FuToken.VOID:
			return "'void'";
		case FuToken.WHEN:
			return "'when'";
		case FuToken.WHILE:
			return "'while'";
		case FuToken.END_OF_LINE:
			return "end-of-line";
		case FuToken.PRE_UNKNOWN:
			return "unknown preprocessor directive";
		case FuToken.PRE_IF:
			return "'#if'";
		case FuToken.PRE_EL_IF:
			return "'#elif'";
		case FuToken.PRE_ELSE:
			return "'#else'";
		case FuToken.PRE_END_IF:
			return "'#endif'";
		default:
			throw new Error();
		}
	}

	check(expected)
	{
		if (this.see(expected))
			return true;
		this.reportError(`Expected ${FuLexer.tokenToString(expected)}, got ${FuLexer.tokenToString(this.currentToken)}`);
		return false;
	}

	#eatPre(token)
	{
		if (this.see(token)) {
			this.#nextPreToken();
			return true;
		}
		return false;
	}

	#parsePrePrimary()
	{
		if (this.#eatPre(FuToken.EXCLAMATION_MARK))
			return !this.#parsePrePrimary();
		if (this.#eatPre(FuToken.LEFT_PARENTHESIS)) {
			let result = this.#parsePreOr();
			this.check(FuToken.RIGHT_PARENTHESIS);
			this.#nextPreToken();
			return result;
		}
		if (this.see(FuToken.ID)) {
			let result = this.#preSymbols.has(this.stringValue);
			this.#nextPreToken();
			return result;
		}
		if (this.#eatPre(FuToken.FALSE))
			return false;
		if (this.#eatPre(FuToken.TRUE))
			return true;
		this.reportError("Invalid preprocessor expression");
		return false;
	}

	#parsePreEquality()
	{
		let result = this.#parsePrePrimary();
		for (;;) {
			if (this.#eatPre(FuToken.EQUAL))
				result = result == this.#parsePrePrimary();
			else if (this.#eatPre(FuToken.NOT_EQUAL))
				result = result != this.#parsePrePrimary();
			else
				return result;
		}
	}

	#parsePreAnd()
	{
		let result = this.#parsePreEquality();
		while (this.#eatPre(FuToken.COND_AND))
			if (!this.#parsePreEquality())
				result = false;
		return result;
	}

	#parsePreOr()
	{
		let result = this.#parsePreAnd();
		while (this.#eatPre(FuToken.COND_OR))
			if (this.#parsePreAnd())
				result = true;
		return result;
	}

	#parsePreExpr()
	{
		this.#lineMode = true;
		this.#nextPreToken();
		let result = this.#parsePreOr();
		this.check(FuToken.END_OF_LINE);
		this.#lineMode = false;
		return result;
	}

	#expectEndOfLine(directive)
	{
		this.#lineMode = true;
		let token = this.#readPreToken();
		if (token != FuToken.END_OF_LINE && token != FuToken.END_OF_FILE)
			this.reportError(`Unexpected characters after '${directive}'`);
		this.#lineMode = false;
	}

	#popPreElse(directive)
	{
		if (this.#preElseStack.length == 0) {
			this.reportError(`'${directive}' with no matching '#if'`);
			return false;
		}
		if (this.#preElseStack.pop() && directive != "#endif")
			this.reportError(`'${directive}' after '#else'`);
		return true;
	}

	#skipUnmet(state)
	{
		this.#skippingUnmet = true;
		for (;;) {
			switch (this.#readPreToken()) {
			case FuToken.END_OF_FILE:
				this.reportError("Expected '#endif', got end-of-file");
				return;
			case FuToken.PRE_IF:
				this.#parsePreExpr();
				this.#skipUnmet(FuPreState.ALREADY);
				break;
			case FuToken.PRE_EL_IF:
				if (state == FuPreState.ALREADY_ELSE)
					this.reportError("'#elif' after '#else'");
				if (this.#parsePreExpr() && state == FuPreState.NOT_YET) {
					this.#preElseStack.push(false);
					return;
				}
				break;
			case FuToken.PRE_ELSE:
				if (state == FuPreState.ALREADY_ELSE)
					this.reportError("'#else' after '#else'");
				this.#expectEndOfLine("#else");
				if (state == FuPreState.NOT_YET) {
					this.#preElseStack.push(true);
					return;
				}
				state = FuPreState.ALREADY_ELSE;
				break;
			case FuToken.PRE_END_IF:
				this.#expectEndOfLine("#endif");
				return;
			default:
				break;
			}
		}
	}

	#readToken()
	{
		for (;;) {
			this.#skippingUnmet = false;
			let token = this.#readPreToken();
			let matched;
			switch (token) {
			case FuToken.END_OF_FILE:
				if (this.#preElseStack.length != 0)
					this.reportError("Expected '#endif', got end-of-file");
				return FuToken.END_OF_FILE;
			case FuToken.PRE_IF:
				if (this.#parsePreExpr())
					this.#preElseStack.push(false);
				else
					this.#skipUnmet(FuPreState.NOT_YET);
				break;
			case FuToken.PRE_EL_IF:
				matched = this.#popPreElse("#elif");
				this.#parsePreExpr();
				if (matched)
					this.#skipUnmet(FuPreState.ALREADY);
				break;
			case FuToken.PRE_ELSE:
				matched = this.#popPreElse("#else");
				this.#expectEndOfLine("#else");
				if (matched)
					this.#skipUnmet(FuPreState.ALREADY_ELSE);
				break;
			case FuToken.PRE_END_IF:
				this.#popPreElse("#endif");
				this.#expectEndOfLine("#endif");
				break;
			default:
				return token;
			}
		}
	}

	nextToken()
	{
		let token = this.currentToken;
		this.currentToken = this.#readToken();
		return token;
	}

	eat(token)
	{
		if (this.see(token)) {
			this.nextToken();
			return true;
		}
		return false;
	}

	expect(expected)
	{
		let found = this.check(expected);
		this.nextToken();
		return found;
	}

	expectOrSkip(expected)
	{
		if (this.check(expected))
			this.nextToken();
		else {
			do
				this.nextToken();
			while (!this.see(FuToken.END_OF_FILE) && !this.eat(expected));
		}
	}
}

export const FuVisibility = {
	PRIVATE : 0,
	INTERNAL : 1,
	PROTECTED : 2,
	PUBLIC : 3,
	NUMERIC_ELEMENT_TYPE : 4,
	FINAL_VALUE_TYPE : 5
}

export const FuCallType = {
	STATIC : 0,
	NORMAL : 1,
	ABSTRACT : 2,
	VIRTUAL : 3,
	OVERRIDE : 4,
	SEALED : 5
}

export const FuPriority = {
	STATEMENT : 0,
	ARGUMENT : 1,
	ASSIGN : 2,
	SELECT : 3,
	SELECT_COND : 4,
	COND_OR : 5,
	COND_AND : 6,
	OR : 7,
	XOR : 8,
	AND : 9,
	EQUALITY : 10,
	REL : 11,
	SHIFT : 12,
	ADD : 13,
	MUL : 14,
	PRIMARY : 15
}

export const FuId = {
	NONE : 0,
	VOID_TYPE : 1,
	NULL_TYPE : 2,
	BASE_PTR : 3,
	TYPE_PARAM0 : 4,
	TYPE_PARAM0_NOT_FINAL : 5,
	TYPE_PARAM0_PREDICATE : 6,
	TYPE_PARAM1 : 7,
	S_BYTE_RANGE : 8,
	BYTE_RANGE : 9,
	SHORT_RANGE : 10,
	U_SHORT_RANGE : 11,
	INT_TYPE : 12,
	N_INT_TYPE : 13,
	LONG_TYPE : 14,
	FLOAT_TYPE : 15,
	DOUBLE_TYPE : 16,
	FLOAT_INT_TYPE : 17,
	FLOATING_TYPE : 18,
	NUMERIC_TYPE : 19,
	BOOL_TYPE : 20,
	STRING_CLASS : 21,
	STRING_PTR_TYPE : 22,
	STRING_STORAGE_TYPE : 23,
	MAIN_ARGS_TYPE : 24,
	ARRAY_PTR_CLASS : 25,
	ARRAY_STORAGE_CLASS : 26,
	EXCEPTION_CLASS : 27,
	LIST_CLASS : 28,
	QUEUE_CLASS : 29,
	STACK_CLASS : 30,
	PRIORITY_QUEUE_CLASS : 31,
	HASH_SET_CLASS : 32,
	SORTED_SET_CLASS : 33,
	DICTIONARY_CLASS : 34,
	SORTED_DICTIONARY_CLASS : 35,
	ORDERED_DICTIONARY_CLASS : 36,
	TEXT_WRITER_CLASS : 37,
	STRING_WRITER_CLASS : 38,
	REGEX_OPTIONS_ENUM : 39,
	REGEX_CLASS : 40,
	MATCH_CLASS : 41,
	JSON_ELEMENT_CLASS : 42,
	LOCK_CLASS : 43,
	STRING_LENGTH : 44,
	ARRAY_LENGTH : 45,
	CONSOLE_ERROR : 46,
	CONSOLE_OUT : 47,
	MAIN : 48,
	CLASS_TO_STRING : 49,
	MATCH_START : 50,
	MATCH_END : 51,
	MATCH_LENGTH : 52,
	MATCH_VALUE : 53,
	MATH_NA_N : 54,
	MATH_NEGATIVE_INFINITY : 55,
	MATH_POSITIVE_INFINITY : 56,
	ENUM_FROM_INT : 57,
	ENUM_HAS_FLAG : 58,
	ENUM_TO_INT : 59,
	INT_TRY_PARSE : 60,
	N_INT_TRY_PARSE : 61,
	LONG_TRY_PARSE : 62,
	FLOAT_TRY_PARSE : 63,
	DOUBLE_TRY_PARSE : 64,
	STRING_CONTAINS : 65,
	STRING_ENDS_WITH : 66,
	STRING_INDEX_OF : 67,
	STRING_LAST_INDEX_OF : 68,
	STRING_REPLACE : 69,
	STRING_STARTS_WITH : 70,
	STRING_SUBSTRING : 71,
	STRING_TO_LOWER : 72,
	STRING_TO_UPPER : 73,
	ARRAY_BINARY_SEARCH_ALL : 74,
	ARRAY_BINARY_SEARCH_PART : 75,
	ARRAY_CONTAINS : 76,
	ARRAY_COPY_TO : 77,
	ARRAY_FILL_ALL : 78,
	ARRAY_FILL_PART : 79,
	ARRAY_SORT_ALL : 80,
	ARRAY_SORT_PART : 81,
	LIST_ADD : 82,
	LIST_ADD_RANGE : 83,
	LIST_ALL : 84,
	LIST_ANY : 85,
	LIST_CLEAR : 86,
	LIST_CONTAINS : 87,
	LIST_COPY_TO : 88,
	LIST_COUNT : 89,
	LIST_INDEX_OF : 90,
	LIST_INSERT : 91,
	LIST_LAST : 92,
	LIST_REMOVE_AT : 93,
	LIST_REMOVE_RANGE : 94,
	LIST_SORT_ALL : 95,
	LIST_SORT_PART : 96,
	QUEUE_CLEAR : 97,
	QUEUE_COUNT : 98,
	QUEUE_DEQUEUE : 99,
	QUEUE_ENQUEUE : 100,
	QUEUE_PEEK : 101,
	STACK_CLEAR : 102,
	STACK_COUNT : 103,
	STACK_PEEK : 104,
	STACK_PUSH : 105,
	STACK_POP : 106,
	PRIORITY_QUEUE_CLEAR : 107,
	PRIORITY_QUEUE_COUNT : 108,
	PRIORITY_QUEUE_DEQUEUE : 109,
	PRIORITY_QUEUE_ENQUEUE : 110,
	PRIORITY_QUEUE_PEEK : 111,
	HASH_SET_ADD : 112,
	HASH_SET_CLEAR : 113,
	HASH_SET_CONTAINS : 114,
	HASH_SET_COUNT : 115,
	HASH_SET_REMOVE : 116,
	SORTED_SET_ADD : 117,
	SORTED_SET_CLEAR : 118,
	SORTED_SET_CONTAINS : 119,
	SORTED_SET_COUNT : 120,
	SORTED_SET_REMOVE : 121,
	DICTIONARY_ADD : 122,
	DICTIONARY_CLEAR : 123,
	DICTIONARY_CONTAINS_KEY : 124,
	DICTIONARY_COUNT : 125,
	DICTIONARY_REMOVE : 126,
	SORTED_DICTIONARY_CLEAR : 127,
	SORTED_DICTIONARY_CONTAINS_KEY : 128,
	SORTED_DICTIONARY_COUNT : 129,
	SORTED_DICTIONARY_REMOVE : 130,
	ORDERED_DICTIONARY_CLEAR : 131,
	ORDERED_DICTIONARY_CONTAINS_KEY : 132,
	ORDERED_DICTIONARY_COUNT : 133,
	ORDERED_DICTIONARY_REMOVE : 134,
	TEXT_WRITER_FLUSH : 135,
	TEXT_WRITER_WRITE : 136,
	TEXT_WRITER_WRITE_CHAR : 137,
	TEXT_WRITER_WRITE_CODE_POINT : 138,
	TEXT_WRITER_WRITE_LINE : 139,
	CONSOLE_READ_LINE : 140,
	CONSOLE_WRITE : 141,
	CONSOLE_WRITE_LINE : 142,
	STRING_WRITER_CLEAR : 143,
	STRING_WRITER_TO_STRING : 144,
	BIT_CONVERTER_INT32_BITS_TO_SINGLE : 145,
	BIT_CONVERTER_INT64_BITS_TO_DOUBLE : 146,
	BIT_CONVERTER_SINGLE_TO_INT32_BITS : 147,
	BIT_CONVERTER_DOUBLE_TO_INT64_BITS : 148,
	CONVERT_TO_BASE64_STRING : 149,
	U_T_F8_GET_BYTE_COUNT : 150,
	U_T_F8_GET_BYTES_ALLOC : 151,
	U_T_F8_GET_BYTES_COPY : 152,
	U_T_F8_GET_STRING : 153,
	ENVIRONMENT_GET_ENVIRONMENT_VARIABLE : 154,
	DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS : 155,
	REGEX_COMPILE : 156,
	REGEX_ESCAPE : 157,
	REGEX_IS_MATCH_STR : 158,
	REGEX_IS_MATCH_REGEX : 159,
	MATCH_FIND_STR : 160,
	MATCH_FIND_REGEX : 161,
	MATCH_GET_CAPTURE : 162,
	JSON_ELEMENT_PARSE : 163,
	JSON_ELEMENT_IS_OBJECT : 164,
	JSON_ELEMENT_IS_ARRAY : 165,
	JSON_ELEMENT_IS_STRING : 166,
	JSON_ELEMENT_IS_NUMBER : 167,
	JSON_ELEMENT_IS_BOOLEAN : 168,
	JSON_ELEMENT_IS_NULL : 169,
	JSON_ELEMENT_GET_OBJECT : 170,
	JSON_ELEMENT_GET_ARRAY : 171,
	JSON_ELEMENT_GET_STRING : 172,
	JSON_ELEMENT_GET_DOUBLE : 173,
	JSON_ELEMENT_GET_BOOLEAN : 174,
	MATH_METHOD : 175,
	MATH_ABS : 176,
	MATH_CEILING : 177,
	MATH_CLAMP : 178,
	MATH_FUSED_MULTIPLY_ADD : 179,
	MATH_IS_FINITE : 180,
	MATH_IS_INFINITY : 181,
	MATH_IS_NA_N : 182,
	MATH_LOG2 : 183,
	MATH_MAX : 184,
	MATH_MIN : 185,
	MATH_ROUND : 186,
	MATH_SQRT : 187,
	MATH_TRUNCATE : 188
}

export class FuDocInline
{
}

export class FuDocText extends FuDocInline
{
	text;

	toString()
	{
		return this.text;
	}
}

export class FuDocCode extends FuDocInline
{
	text;

	toString()
	{
		return `\`${this.text}\``;
	}
}

export class FuDocLine extends FuDocInline
{

	toString()
	{
		return "\n";
	}
}

export class FuDocBlock
{
}

export class FuDocPara extends FuDocBlock
{
	children = [];

	toString()
	{
		const w = new StringWriter();
		for (const inline of this.children)
			w.write(String(inline));
		return w.toString();
	}
}

export class FuDocList extends FuDocBlock
{
	items = [];

	toString()
	{
		const w = new StringWriter();
		for (const item of this.items) {
			w.write("* ");
			w.write(String(item));
			w.write(String.fromCharCode(10));
		}
		return w.toString();
	}
}

export class FuCodeDoc
{
	summary = new FuDocPara();
	details = [];

	toString()
	{
		const w = new StringWriter();
		w.write(String(this.summary));
		for (const block of this.details) {
			w.write("\n\n");
			w.write(String(block));
		}
		return w.toString();
	}
}

export class FuVisitor
{

	visitOptionalStatement(statement)
	{
		if (statement != null)
			statement.acceptStatement(this);
	}
}

export class FuStatement
{
	loc = 0;

	getLocLength()
	{
		return 0;
	}
}

export class FuExpr extends FuStatement
{
	type;

	completesNormally()
	{
		return true;
	}

	toString()
	{
		throw new Error();
	}

	hasSideEffect()
	{
		return false;
	}

	isIndexing()
	{
		return false;
	}

	isLiteralZero()
	{
		return false;
	}

	intValue()
	{
		throw new Error();
	}

	isConst(varIsConst)
	{
		return false;
	}

	accept(visitor, parent)
	{
		throw new Error();
	}

	acceptStatement(visitor)
	{
		visitor.visitExpr(this);
	}

	isLocalReference()
	{
		return false;
	}

	isReferenceTo(symbol)
	{
		return false;
	}

	isSimple()
	{
		return false;
	}

	isNewString(substringOffset)
	{
		return false;
	}

	isUnique()
	{
		return false;
	}

	setShared()
	{
	}
}

export class FuName extends FuExpr
{
	name = "";

	getLocLength()
	{
		return this.name.length;
	}
}

export class FuSymbol extends FuName
{
	id = FuId.NONE;
	next;
	parent;
	documentation = null;

	getSymbol()
	{
		return this;
	}

	toString()
	{
		return this.name;
	}

	getHover()
	{
		return this.name;
	}
}

export class FuScope extends FuSymbol
{
	dict = {};
	first = null;
	last = null;

	count()
	{
		return Object.keys(this.dict).length;
	}

	contains(symbol)
	{
		return this.dict.hasOwnProperty(symbol.name);
	}

	tryLookup(name, global)
	{
		for (let scope = this; scope != null && (global || !(scope instanceof FuProgram || scope instanceof FuSystem)); scope = scope.parent) {
			if (scope.dict.hasOwnProperty(name))
				return scope.dict[name];
		}
		return null;
	}

	addToList(symbol)
	{
		symbol.next = null;
		symbol.parent = this;
		if (this.first == null)
			this.first = symbol;
		else
			this.last.next = symbol;
		this.last = symbol;
	}

	add(symbol)
	{
		this.dict[symbol.name] = symbol;
		this.addToList(symbol);
	}

	encloses(symbol)
	{
		for (let scope = symbol.parent; scope != null; scope = scope.parent) {
			if (scope == this)
				return true;
		}
		return false;
	}
}

export class FuAggregateInitializer extends FuExpr
{
	items = [];

	accept(visitor, parent)
	{
		visitor.visitAggregateInitializer(this);
	}
}

export class FuLiteral extends FuExpr
{

	isConst(varIsConst)
	{
		return true;
	}

	isSimple()
	{
		return true;
	}
}

class FuLiteralNull extends FuLiteral
{

	getLocLength()
	{
		return 4;
	}

	isDefaultValue()
	{
		return true;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralNull();
	}

	isUnique()
	{
		return true;
	}

	toString()
	{
		return "null";
	}
}

class FuLiteralFalse extends FuLiteral
{

	getLocLength()
	{
		return 5;
	}

	isDefaultValue()
	{
		return true;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralFalse();
	}

	toString()
	{
		return "false";
	}
}

class FuLiteralTrue extends FuLiteral
{

	getLocLength()
	{
		return 4;
	}

	isDefaultValue()
	{
		return false;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralTrue();
	}

	toString()
	{
		return "true";
	}
}

class FuLiteralLong extends FuLiteral
{
	value;

	isLiteralZero()
	{
		return this.value == 0;
	}

	intValue()
	{
		return Number(this.value);
	}

	isDefaultValue()
	{
		return this.value == 0;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralLong(this.value, parent);
	}

	toString()
	{
		return `${this.value}`;
	}
}

class FuLiteralHex extends FuLiteralLong
{

	accept(visitor, parent)
	{
		visitor.visitLiteralHex(this.value);
	}

	toString()
	{
		return `0x${this.value.toString(16)}`;
	}
}

class FuLiteralChar extends FuLiteralLong
{

	static new(value, loc)
	{
		return Object.assign(new FuLiteralChar(), { loc: loc, type: FuRangeType.new(value, value), value: BigInt(value) });
	}

	getLocLength()
	{
		return this.value >= 0x10000 || this.value == 10 || this.value == 13 || this.value == 9 || this.value == 92 || this.value == 39 ? 4 : 3;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralChar(Number(this.value));
	}

	toString()
	{
		let c = Number(this.value);
		switch (c) {
		case 10:
			return "'\\n'";
		case 13:
			return "'\\r'";
		case 9:
			return "'\\t'";
		case 92:
			return "'\\\\'";
		case 39:
			return "'\\''";
		default:
			return `'${String.fromCodePoint(c)}'`;
		}
	}
}

class FuLiteralDouble extends FuLiteral
{
	value;

	isDefaultValue()
	{
		return this.value == 0 && 1.0 / this.value > 0;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralDouble(this.value);
	}

	toString()
	{
		return `${this.value}`;
	}
}

class FuLiteralString extends FuLiteral
{
	value;

	isDefaultValue()
	{
		return false;
	}

	getLocLength()
	{
		return this.value.length + 2;
	}

	accept(visitor, parent)
	{
		visitor.visitLiteralString(this.value);
	}

	toString()
	{
		return `\"${this.value}\"`;
	}

	getAsciiLength()
	{
		let length = 0;
		let escaped = false;
		for (const c of this.value) {
			if (c.codePointAt(0) < 0 || c.codePointAt(0) > 127)
				return -1;
			if (!escaped && c.codePointAt(0) == 92)
				escaped = true;
			else {
				length++;
				escaped = false;
			}
		}
		return length;
	}

	getAsciiAt(i)
	{
		let escaped = false;
		for (const c of this.value) {
			if (c.codePointAt(0) < 0 || c.codePointAt(0) > 127)
				return -1;
			if (!escaped && c.codePointAt(0) == 92)
				escaped = true;
			else if (i == 0)
				return escaped ? FuLexer.getEscapedChar(c.codePointAt(0)) : c.codePointAt(0);
			else {
				i--;
				escaped = false;
			}
		}
		return -1;
	}

	getOneAscii()
	{
		switch (this.value.length) {
		case 1:
			let c = this.value.charCodeAt(0);
			return c >= 0 && c <= 127 ? c : -1;
		case 2:
			return this.value.charCodeAt(0) == 92 ? FuLexer.getEscapedChar(this.value.charCodeAt(1)) : -1;
		default:
			return -1;
		}
	}
}

export class FuInterpolatedPart
{
	prefix;
	argument;
	widthExpr;
	width;
	format;
	precision;
}

export class FuInterpolatedString extends FuExpr
{
	parts = [];
	suffix;

	addPart(prefix, arg, widthExpr = null, format = 32, precision = -1)
	{
		this.parts.push(new FuInterpolatedPart());
		let part = this.parts.at(-1);
		part.prefix = prefix;
		part.argument = arg;
		part.widthExpr = widthExpr;
		part.format = format;
		part.precision = precision;
	}

	getLocLength()
	{
		return 2;
	}

	accept(visitor, parent)
	{
		visitor.visitInterpolatedString(this, parent);
	}

	isNewString(substringOffset)
	{
		return true;
	}

	isToString(format)
	{
		return this.suffix.length == 0 && this.parts.length == 1 && this.parts[0].prefix.length == 0 && this.parts[0].widthExpr == null && (this.parts[0].format | 0x20) == format;
	}

	toString()
	{
		const result = new StringWriter();
		result.write("$\"");
		for (const part of this.parts) {
			result.write(part.prefix.replaceAll("{", "{{").replaceAll("}", "}}"));
			result.write(String.fromCharCode(123));
			result.write(String(part.argument));
			if (part.widthExpr != null) {
				result.write(String.fromCharCode(44));
				result.write(String(part.widthExpr));
			}
			if (part.format != 32) {
				result.write(String.fromCharCode(58));
				result.write(String.fromCharCode(part.format));
				if (part.precision >= 0)
					result.write(String(part.precision));
			}
			result.write(String.fromCharCode(125));
		}
		result.write(this.suffix.replaceAll("{", "{{").replaceAll("}", "}}"));
		result.write(String.fromCharCode(34));
		return result.toString();
	}
}

class FuImplicitEnumValue extends FuExpr
{
	value;

	intValue()
	{
		return this.value;
	}
}

export class FuSymbolReference extends FuName
{
	left = null;
	symbol;

	intValue()
	{
		let konst = this.symbol;
		return konst.value.intValue();
	}

	accept(visitor, parent)
	{
		visitor.visitSymbolReference(this, parent);
	}

	isLocalReference()
	{
		return this.left == null;
	}

	isReferenceTo(symbol)
	{
		return this.symbol == symbol;
	}

	isSimple()
	{
		return this.left == null || this.left.isLocalReference();
	}

	isConst(varIsConst)
	{
		return this.symbol.isConst(varIsConst) && (this.left == null || this.left.isConst(varIsConst));
	}

	isNewString(substringOffset)
	{
		return this.symbol.id == FuId.MATCH_VALUE;
	}

	setShared()
	{
		let varOrField;
		let dynamic;
		if ((varOrField = this.symbol) instanceof FuNamedValue && (dynamic = varOrField.type) instanceof FuDynamicPtrType)
			dynamic.unique = false;
	}

	getSymbol()
	{
		return this.symbol;
	}

	toString()
	{
		return this.left != null ? `${this.left}.${this.name}` : this.name;
	}
}

export class FuUnaryExpr extends FuExpr
{
	op;
	inner;

	getLocLength()
	{
		switch (this.op) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			return 2;
		case FuToken.MINUS:
		case FuToken.TILDE:
		case FuToken.EXCLAMATION_MARK:
		case FuToken.HASH:
		case FuToken.QUESTION_MARK:
			return 1;
		case FuToken.NEW:
			return 3;
		case FuToken.RESOURCE:
			return 8;
		default:
			throw new Error();
		}
	}
}

export class FuPrefixExpr extends FuUnaryExpr
{

	intValue()
	{
		console.assert(this.op == FuToken.TILDE);
		return ~this.inner.intValue();
	}

	hasSideEffect()
	{
		return this.op == FuToken.INCREMENT || this.op == FuToken.DECREMENT;
	}

	isConst(varIsConst)
	{
		return (this.op == FuToken.MINUS || this.op == FuToken.TILDE || this.op == FuToken.EXCLAMATION_MARK || this.op == FuToken.RESOURCE) && this.inner.isConst(varIsConst);
	}

	accept(visitor, parent)
	{
		visitor.visitPrefixExpr(this, parent);
	}

	isUnique()
	{
		return this.op == FuToken.NEW && !(this.inner instanceof FuAggregateInitializer);
	}
}

export class FuPostfixExpr extends FuUnaryExpr
{

	hasSideEffect()
	{
		return true;
	}

	accept(visitor, parent)
	{
		visitor.visitPostfixExpr(this, parent);
	}
}

export class FuBinaryExpr extends FuExpr
{
	left;
	op;
	right;

	getLocLength()
	{
		switch (this.op) {
		case FuToken.LEFT_BRACKET:
		case FuToken.LEFT_BRACE:
		case FuToken.PLUS:
		case FuToken.MINUS:
		case FuToken.ASTERISK:
		case FuToken.SLASH:
		case FuToken.MOD:
		case FuToken.AND:
		case FuToken.OR:
		case FuToken.XOR:
		case FuToken.LESS:
		case FuToken.GREATER:
		case FuToken.ASSIGN:
			return 1;
		case FuToken.SHIFT_LEFT:
		case FuToken.SHIFT_RIGHT:
		case FuToken.EQUAL:
		case FuToken.NOT_EQUAL:
		case FuToken.LESS_OR_EQUAL:
		case FuToken.GREATER_OR_EQUAL:
		case FuToken.COND_AND:
		case FuToken.COND_OR:
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
		case FuToken.IS:
			return 2;
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			return 3;
		case FuToken.WHEN:
			return 0;
		default:
			throw new Error();
		}
	}

	isIndexing()
	{
		return this.op == FuToken.LEFT_BRACKET;
	}

	intValue()
	{
		switch (this.op) {
		case FuToken.AND:
			return this.left.intValue() & this.right.intValue();
		case FuToken.OR:
			return this.left.intValue() | this.right.intValue();
		case FuToken.XOR:
			return this.left.intValue() ^ this.right.intValue();
		default:
			throw new Error();
		}
	}

	isConst(varIsConst)
	{
		return this.left.isConst(varIsConst) && this.right.isConst(varIsConst);
	}

	accept(visitor, parent)
	{
		visitor.visitBinaryExpr(this, parent);
	}

	isSimple()
	{
		return this.op == FuToken.LEFT_BRACKET && this.left.isLocalReference() && (this.right.isConst(false) || this.right.isLocalReference());
	}

	isNewString(substringOffset)
	{
		return this.op == FuToken.PLUS && this.type.id == FuId.STRING_STORAGE_TYPE;
	}

	isRel()
	{
		switch (this.op) {
		case FuToken.EQUAL:
		case FuToken.NOT_EQUAL:
		case FuToken.LESS:
		case FuToken.LESS_OR_EQUAL:
		case FuToken.GREATER:
		case FuToken.GREATER_OR_EQUAL:
			return true;
		default:
			return false;
		}
	}

	hasSideEffect()
	{
		switch (this.op) {
		case FuToken.ASSIGN:
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			return true;
		default:
			return false;
		}
	}

	getOpString()
	{
		switch (this.op) {
		case FuToken.PLUS:
			return "+";
		case FuToken.MINUS:
			return "-";
		case FuToken.ASTERISK:
			return "*";
		case FuToken.SLASH:
			return "/";
		case FuToken.MOD:
			return "%";
		case FuToken.SHIFT_LEFT:
			return "<<";
		case FuToken.SHIFT_RIGHT:
			return ">>";
		case FuToken.LESS:
			return "<";
		case FuToken.LESS_OR_EQUAL:
			return "<=";
		case FuToken.GREATER:
			return ">";
		case FuToken.GREATER_OR_EQUAL:
			return ">=";
		case FuToken.EQUAL:
			return "==";
		case FuToken.NOT_EQUAL:
			return "!=";
		case FuToken.AND:
			return "&";
		case FuToken.OR:
			return "|";
		case FuToken.XOR:
			return "^";
		case FuToken.COND_AND:
			return "&&";
		case FuToken.COND_OR:
			return "||";
		case FuToken.ASSIGN:
			return "=";
		case FuToken.ADD_ASSIGN:
			return "+=";
		case FuToken.SUB_ASSIGN:
			return "-=";
		case FuToken.MUL_ASSIGN:
			return "*=";
		case FuToken.DIV_ASSIGN:
			return "/=";
		case FuToken.MOD_ASSIGN:
			return "%=";
		case FuToken.SHIFT_LEFT_ASSIGN:
			return "<<=";
		case FuToken.SHIFT_RIGHT_ASSIGN:
			return ">>=";
		case FuToken.AND_ASSIGN:
			return "&=";
		case FuToken.OR_ASSIGN:
			return "|=";
		case FuToken.XOR_ASSIGN:
			return "^=";
		default:
			throw new Error();
		}
	}

	toString()
	{
		return this.op == FuToken.LEFT_BRACKET ? `${this.left}[${this.right}]` : `(${this.left} ${this.getOpString()} ${this.right})`;
	}
}

export class FuSelectExpr extends FuExpr
{
	cond;
	onTrue;
	onFalse;

	getLocLength()
	{
		return 1;
	}

	isConst(varIsConst)
	{
		return this.cond.isConst(varIsConst) && this.onTrue.isConst(varIsConst) && this.onFalse.isConst(varIsConst);
	}

	accept(visitor, parent)
	{
		visitor.visitSelectExpr(this, parent);
	}

	isUnique()
	{
		return this.onTrue.isUnique() && this.onFalse.isUnique();
	}

	setShared()
	{
		this.onTrue.setShared();
		this.onFalse.setShared();
	}

	toString()
	{
		return `(${this.cond} ? ${this.onTrue} : ${this.onFalse})`;
	}
}

export class FuCallExpr extends FuExpr
{
	method;
	arguments_ = [];

	hasSideEffect()
	{
		return true;
	}

	isConst(varIsConst)
	{
		let method = this.method.symbol;
		return method.isPure() && this.arguments_.every(arg => arg.isConst(varIsConst));
	}

	accept(visitor, parent)
	{
		visitor.visitCallExpr(this, parent);
	}

	isNewString(substringOffset)
	{
		return this.type.id == FuId.STRING_STORAGE_TYPE && this.method.symbol.id != FuId.LIST_LAST && this.method.symbol.id != FuId.QUEUE_PEEK && this.method.symbol.id != FuId.STACK_PEEK && (substringOffset || this.method.symbol.id != FuId.STRING_SUBSTRING || this.arguments_.length != 1);
	}

	toString()
	{
		return this.method.name;
	}
}

class FuLambdaExpr extends FuScope
{
	body;

	accept(visitor, parent)
	{
		visitor.visitLambdaExpr(this);
	}
}

export class FuCondCompletionStatement extends FuScope
{
	#completesNormallyValue;

	completesNormally()
	{
		return this.#completesNormallyValue;
	}

	setCompletesNormally(value)
	{
		this.#completesNormallyValue = value;
	}
}

export class FuBlock extends FuCondCompletionStatement
{
	statements = [];

	acceptStatement(visitor)
	{
		visitor.visitBlock(this);
	}
}

export class FuAssert extends FuStatement
{
	cond;
	message = null;

	getLocLength()
	{
		return 6;
	}

	completesNormally()
	{
		return !(this.cond instanceof FuLiteralFalse);
	}

	acceptStatement(visitor)
	{
		visitor.visitAssert(this);
	}
}

export class FuLoop extends FuCondCompletionStatement
{
	cond;
	body;
	hasBreak = false;
}

class FuBreak extends FuStatement
{
	loopOrSwitch;

	getLocLength()
	{
		return 5;
	}

	completesNormally()
	{
		return false;
	}

	acceptStatement(visitor)
	{
		visitor.visitBreak(this);
	}
}

class FuContinue extends FuStatement
{
	loop;

	getLocLength()
	{
		return 8;
	}

	completesNormally()
	{
		return false;
	}

	acceptStatement(visitor)
	{
		visitor.visitContinue(this);
	}
}

class FuDoWhile extends FuLoop
{

	getLocLength()
	{
		return 2;
	}

	acceptStatement(visitor)
	{
		visitor.visitDoWhile(this);
	}
}

class FuFor extends FuLoop
{
	init;
	advance;
	isRange = false;
	isIndVarUsed;
	rangeStep;

	getLocLength()
	{
		return 3;
	}

	acceptStatement(visitor)
	{
		visitor.visitFor(this);
	}
}

class FuForeach extends FuLoop
{
	collection;

	getLocLength()
	{
		return 7;
	}

	acceptStatement(visitor)
	{
		visitor.visitForeach(this);
	}

	getVar()
	{
		let result = this.first;
		return result;
	}

	getValueVar()
	{
		return this.getVar().nextVar();
	}
}

class FuIf extends FuCondCompletionStatement
{
	cond;
	onTrue;
	onFalse;

	getLocLength()
	{
		return 2;
	}

	acceptStatement(visitor)
	{
		visitor.visitIf(this);
	}
}

class FuLock extends FuStatement
{
	lock;
	body;

	getLocLength()
	{
		return 4;
	}

	completesNormally()
	{
		return this.body.completesNormally();
	}

	acceptStatement(visitor)
	{
		visitor.visitLock(this);
	}
}

export class FuNative extends FuSymbol
{
	content;

	getLocLength()
	{
		return 6;
	}

	completesNormally()
	{
		return true;
	}

	acceptStatement(visitor)
	{
		visitor.visitNative(this);
	}

	getFollowingMember()
	{
		for (let symbol = this.next; symbol != null; symbol = symbol.next) {
			let member;
			if ((member = symbol) instanceof FuMember)
				return member;
		}
		return null;
	}
}

class FuReturn extends FuScope
{
	value;

	getLocLength()
	{
		return 6;
	}

	completesNormally()
	{
		return false;
	}

	acceptStatement(visitor)
	{
		visitor.visitReturn(this);
	}
}

export class FuCase
{
	values = [];
	body = [];
}

export class FuSwitch extends FuCondCompletionStatement
{
	value;
	cases = [];
	defaultBody = [];

	getLocLength()
	{
		return 6;
	}

	acceptStatement(visitor)
	{
		visitor.visitSwitch(this);
	}

	isTypeMatching()
	{
		let klass;
		return (klass = this.value.type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS;
	}

	hasWhen()
	{
		return this.cases.some(kase => kase.values.some(value => {
			let when1;
			return (when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN;
		}
		));
	}

	static lengthWithoutTrailingBreak(body)
	{
		let length = body.length;
		if (length > 0 && body[length - 1] instanceof FuBreak)
			length--;
		return length;
	}

	hasDefault()
	{
		return FuSwitch.lengthWithoutTrailingBreak(this.defaultBody) > 0;
	}

	static #hasBreak(statement)
	{
		if (statement instanceof FuBreak)
			return true;
		else if (statement instanceof FuIf) {
			const ifStatement = statement;
			return FuSwitch.#hasBreak(ifStatement.onTrue) || (ifStatement.onFalse != null && FuSwitch.#hasBreak(ifStatement.onFalse));
		}
		else if (statement instanceof FuBlock) {
			const block = statement;
			return block.statements.some(child => FuSwitch.#hasBreak(child));
		}
		else
			return false;
	}

	static hasEarlyBreak(body)
	{
		let length = FuSwitch.lengthWithoutTrailingBreak(body);
		for (let i = 0; i < length; i++) {
			if (FuSwitch.#hasBreak(body[i]))
				return true;
		}
		return false;
	}

	static #listHasContinue(statements)
	{
		return statements.some(statement => FuSwitch.#hasContinue(statement));
	}

	static #hasContinue(statement)
	{
		if (statement instanceof FuContinue)
			return true;
		else if (statement instanceof FuIf) {
			const ifStatement = statement;
			return FuSwitch.#hasContinue(ifStatement.onTrue) || (ifStatement.onFalse != null && FuSwitch.#hasContinue(ifStatement.onFalse));
		}
		else if (statement instanceof FuSwitch) {
			const switchStatement = statement;
			return switchStatement.cases.some(kase => FuSwitch.#listHasContinue(kase.body)) || FuSwitch.#listHasContinue(switchStatement.defaultBody);
		}
		else if (statement instanceof FuBlock) {
			const block = statement;
			return FuSwitch.#listHasContinue(block.statements);
		}
		else
			return false;
	}

	static hasEarlyBreakAndContinue(body)
	{
		return FuSwitch.hasEarlyBreak(body) && FuSwitch.#listHasContinue(body);
	}
}

export class FuThrow extends FuStatement
{
	class;
	message;

	getLocLength()
	{
		return 5;
	}

	completesNormally()
	{
		return false;
	}

	acceptStatement(visitor)
	{
		visitor.visitThrow(this);
	}
}

class FuWhile extends FuLoop
{

	getLocLength()
	{
		return 5;
	}

	acceptStatement(visitor)
	{
		visitor.visitWhile(this);
	}
}

export class FuParameters extends FuScope
{
}

export class FuType extends FuScope
{
	nullable = false;

	getArraySuffix()
	{
		return "";
	}

	isAssignableFrom(right)
	{
		return this == right;
	}

	equalsType(right)
	{
		return this == right;
	}

	isArray()
	{
		return false;
	}

	isFinal()
	{
		return false;
	}

	getBaseType()
	{
		return this;
	}

	getStorageType()
	{
		return this;
	}

	asClassType()
	{
		let klass = this;
		return klass;
	}
}

class FuNumericType extends FuType
{
}

class FuIntegerType extends FuNumericType
{

	isAssignableFrom(right)
	{
		return right instanceof FuIntegerType || right.id == FuId.FLOAT_INT_TYPE;
	}
}

class FuRangeType extends FuIntegerType
{
	min;
	max;

	static #addMinMaxValue(target, name, value)
	{
		let type = target.min == target.max ? target : Object.assign(new FuRangeType(), { min: value, max: value });
		target.add(Object.assign(new FuConst(), { visibility: FuVisibility.PUBLIC, name: name, value: Object.assign(new FuLiteralLong(), { type: type, value: BigInt(value) }), visitStatus: FuVisitStatus.DONE }));
	}

	static new(min, max)
	{
		console.assert(min <= max);
		let result = Object.assign(new FuRangeType(), { id: min >= 0 && max <= 255 ? FuId.BYTE_RANGE : min >= -128 && max <= 127 ? FuId.S_BYTE_RANGE : min >= -32768 && max <= 32767 ? FuId.SHORT_RANGE : min >= 0 && max <= 65535 ? FuId.U_SHORT_RANGE : FuId.INT_TYPE, min: min, max: max });
		FuRangeType.#addMinMaxValue(result, "MinValue", min);
		FuRangeType.#addMinMaxValue(result, "MaxValue", max);
		return result;
	}

	toString()
	{
		return this.min == this.max ? `${this.min}` : `(${this.min} .. ${this.max})`;
	}

	isAssignableFrom(right)
	{
		if (right instanceof FuRangeType) {
			const range = right;
			return this.min <= range.max && this.max >= range.min;
		}
		else if (right instanceof FuIntegerType)
			return true;
		else
			return right.id == FuId.FLOAT_INT_TYPE;
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuRangeType && this.min == that.min && this.max == that.max;
	}

	static getMask(v)
	{
		v |= v >> 1;
		v |= v >> 2;
		v |= v >> 4;
		v |= v >> 8;
		v |= v >> 16;
		return v;
	}

	getVariableBits()
	{
		return FuRangeType.getMask(this.min ^ this.max);
	}
}

class FuFloatingType extends FuNumericType
{

	isAssignableFrom(right)
	{
		return right instanceof FuNumericType;
	}
}

export class FuNamedValue extends FuSymbol
{
	typeExpr;
	value;

	isAssignableStorage()
	{
		return this.type instanceof FuStorageType && !(this.type instanceof FuArrayStorageType) && this.value != null && !(this.value instanceof FuSymbolReference) && !(this.value instanceof FuAggregateInitializer);
	}

	writeTypeAndName(w)
	{
		w.write(String(this.type));
		w.write(String.fromCharCode(32));
		w.write(this.name);
	}
}

export class FuMember extends FuNamedValue
{
	constructor()
	{
		super();
	}
	visibility;
	startLine;
	startColumn;
	endLine;
	endColumn;

	getHover()
	{
		return `${this.type} ${this.name}`;
	}
}

export class FuVar extends FuNamedValue
{
	isAssigned = false;

	static new(type, name, defaultValue = null)
	{
		return Object.assign(new FuVar(), { type: type, name: name, value: defaultValue });
	}

	isConst(varIsConst)
	{
		return varIsConst;
	}

	accept(visitor, parent)
	{
		visitor.visitVar(this);
	}

	nextVar()
	{
		let def = this.next;
		return def;
	}

	getHover()
	{
		return `(${this.parent instanceof FuParameters ? "parameter" : "local variable"}) ${this.type} ${this.name}`;
	}
}

const FuVisitStatus = {
	NOT_YET : 0,
	IN_PROGRESS : 1,
	DONE : 2
}

export class FuConst extends FuMember
{
	inMethod;
	inMethodIndex = 0;
	visitStatus;

	isConst(varIsConst)
	{
		return true;
	}

	acceptStatement(visitor)
	{
		visitor.visitConst(this);
	}

	isStatic()
	{
		return true;
	}

	getHover()
	{
		return `const ${this.type} ${this.name}`;
	}
}

export class FuField extends FuMember
{

	isStatic()
	{
		return false;
	}

	getHover()
	{
		return `(field) ${this.type} ${this.name}`;
	}
}

class FuProperty extends FuMember
{

	isStatic()
	{
		return false;
	}

	isConst(varIsConst)
	{
		return this.id == FuId.STRING_LENGTH || this.id == FuId.ARRAY_LENGTH;
	}

	static new(type, id, name)
	{
		return Object.assign(new FuProperty(), { visibility: FuVisibility.PUBLIC, type: type, id: id, name: name });
	}
}

class FuStaticProperty extends FuMember
{

	isStatic()
	{
		return true;
	}

	static new(type, id, name)
	{
		return Object.assign(new FuStaticProperty(), { visibility: FuVisibility.PUBLIC, type: type, id: id, name: name });
	}
}

export class FuThrowsDeclaration extends FuSymbolReference
{
	documentation;
}

export class FuMethodBase extends FuMember
{
	parameters = new FuParameters();
	throws = [];
	body;
	isLive = false;
	calls = new Set();

	getHover()
	{
		return "(constructor)";
	}

	isStatic()
	{
		return false;
	}

	addThis(klass, isMutator)
	{
		let type = isMutator ? new FuReadWriteClassType() : new FuClassType();
		type.class = klass;
		this.parameters.add(FuVar.new(type, "this"));
	}

	isMutator()
	{
		return this.parameters.first.type instanceof FuReadWriteClassType;
	}
}

export class FuMethod extends FuMethodBase
{
	callType;

	static new(klass, visibility, callType, type, id, name, isMutator, param0 = null, param1 = null, param2 = null, param3 = null)
	{
		let result = Object.assign(new FuMethod(), { visibility: visibility, callType: callType, type: type, id: id, name: name, isLive: true });
		if (callType != FuCallType.STATIC)
			result.addThis(klass, isMutator);
		if (param0 != null) {
			result.parameters.add(param0);
			if (param1 != null) {
				result.parameters.add(param1);
				if (param2 != null) {
					result.parameters.add(param2);
					if (param3 != null)
						result.parameters.add(param3);
				}
			}
		}
		return result;
	}

	isStatic()
	{
		return this.callType == FuCallType.STATIC;
	}

	isAbstractOrVirtual()
	{
		return this.callType == FuCallType.ABSTRACT || this.callType == FuCallType.VIRTUAL;
	}

	isAbstractVirtualOrOverride()
	{
		return this.callType == FuCallType.ABSTRACT || this.callType == FuCallType.VIRTUAL || this.callType == FuCallType.OVERRIDE;
	}

	static callTypeToString(callType)
	{
		switch (callType) {
		case FuCallType.STATIC:
			return "static";
		case FuCallType.ABSTRACT:
			return "abstract";
		case FuCallType.VIRTUAL:
			return "virtual";
		case FuCallType.OVERRIDE:
			return "override";
		case FuCallType.SEALED:
			return "sealed";
		default:
			throw new Error();
		}
	}

	firstParameter()
	{
		let first = this.parameters.first;
		return this.isStatic() ? first : first.nextVar();
	}

	getParametersCount()
	{
		let c = this.parameters.count();
		return this.isStatic() ? c : c - 1;
	}

	getDeclaringMethod()
	{
		let method = this;
		while (method.callType == FuCallType.OVERRIDE) {
			let baseMethod = method.parent.parent.tryLookup(method.name, false);
			method = baseMethod;
		}
		return method;
	}

	isPure()
	{
		if (!this.isStatic())
			return false;
		for (let param = this.firstParameter(); param != null; param = param.nextVar()) {
			if (param.type instanceof FuNumericType || param.type instanceof FuEnum || param.type instanceof FuStringType) {
			}
			else
				return false;
		}
		let ret;
		return (ret = this.body) instanceof FuReturn && ret.value.isConst(true);
	}

	getHover()
	{
		const w = new StringWriter();
		if (this.callType != FuCallType.NORMAL) {
			w.write(FuMethod.callTypeToString(this.callType));
			w.write(String.fromCharCode(32));
		}
		this.writeTypeAndName(w);
		if (!this.isStatic() && this.isMutator())
			w.write(String.fromCharCode(33));
		w.write(String.fromCharCode(40));
		for (let param = this.firstParameter(); param != null;) {
			param.writeTypeAndName(w);
			param = param.nextVar();
			if (param == null)
				break;
			w.write(", ");
		}
		w.write(String.fromCharCode(41));
		return w.toString();
	}
}

class FuMethodGroup extends FuMember
{
	constructor()
	{
		super();
	}
	methods = new Array(2);

	isStatic()
	{
		throw new Error();
	}

	static new(method0, method1)
	{
		let result = Object.assign(new FuMethodGroup(), { visibility: method0.visibility, name: method0.name });
		result.methods[0] = method0;
		result.methods[1] = method1;
		return result;
	}
}

export class FuContainerType extends FuType
{
	isPublic = false;
	startLine;
	startColumn;
	endLine;
	endColumn;

	isConst(varIsConst)
	{
		return true;
	}
}

export class FuEnum extends FuContainerType
{
	hasExplicitValue = false;

	getFirstValue()
	{
		let symbol = this.first;
		while (!(symbol instanceof FuConst))
			symbol = symbol.next;
		return symbol;
	}

	acceptValues(visitor)
	{
		let previous = null;
		for (let symbol = this.first; symbol != null; symbol = symbol.next) {
			let konst;
			if ((konst = symbol) instanceof FuConst) {
				visitor.visitEnumValue(konst, previous);
				previous = konst;
			}
		}
	}

	getHover()
	{
		return `enum ${this.name}`;
	}
}

class FuEnumFlags extends FuEnum
{
}

export class FuClass extends FuContainerType
{
	callType;
	typeParameterCount = 0;
	hasSubclasses = false;
	baseClass = new FuSymbolReference();
	constructor_;
	constArrays = [];
	cppFriends = new Set();
	#natives = [];

	hasBaseClass()
	{
		return this.baseClass.name.length > 0;
	}

	setBaseClass(baseClass)
	{
		this.parent = baseClass;
		this.baseClass.name = baseClass.name;
		this.baseClass.symbol = baseClass;
	}

	addsVirtualMethods()
	{
		for (let symbol = this.first; symbol != null; symbol = symbol.next) {
			let method;
			if ((method = symbol) instanceof FuMethod && method.isAbstractOrVirtual())
				return true;
		}
		return false;
	}

	static new(callType, id, name, typeParameterCount = 0)
	{
		return Object.assign(new FuClass(), { callType: callType, id: id, name: name, typeParameterCount: typeParameterCount });
	}

	addMethod(type, id, name, isMutator, param0 = null, param1 = null, param2 = null, param3 = null)
	{
		this.add(FuMethod.new(this, FuVisibility.PUBLIC, FuCallType.NORMAL, type, id, name, isMutator, param0, param1, param2, param3));
	}

	addStaticMethod(type, id, name, param0 = null, param1 = null, param2 = null)
	{
		this.add(FuMethod.new(this, FuVisibility.PUBLIC, FuCallType.STATIC, type, id, name, false, param0, param1, param2));
	}

	addNative(nat)
	{
		this.addToList(nat);
		this.#natives.push(nat);
	}

	isSameOrBaseOf(derived)
	{
		while (derived != this) {
			let parent;
			if ((parent = derived.parent) instanceof FuClass)
				derived = parent;
			else
				return false;
		}
		return true;
	}

	getLowestCommonAncestor(other)
	{
		for (;;) {
			if (other.isSameOrBaseOf(this))
				return other;
			let parent;
			if ((parent = other.parent) instanceof FuClass)
				other = parent;
			else
				return null;
		}
	}

	hasToString()
	{
		let method;
		return (method = this.tryLookup("ToString", false)) instanceof FuMethod && method.id == FuId.CLASS_TO_STRING;
	}

	addsToString()
	{
		let method;
		return this.dict.hasOwnProperty("ToString") && (method = this.dict["ToString"]) instanceof FuMethod && method.id == FuId.CLASS_TO_STRING && method.callType != FuCallType.OVERRIDE && method.callType != FuCallType.SEALED;
	}

	getHover()
	{
		return `class ${this.name}`;
	}
}

export class FuClassType extends FuType
{
	class;
	typeArg0;
	typeArg1;

	getElementType()
	{
		return this.typeArg0;
	}

	getKeyType()
	{
		return this.typeArg0;
	}

	getValueType()
	{
		return this.typeArg1;
	}

	isArray()
	{
		return this.class.id == FuId.ARRAY_PTR_CLASS || this.class.id == FuId.ARRAY_STORAGE_CLASS;
	}

	getBaseType()
	{
		return this.isArray() ? this.getElementType().getBaseType() : this;
	}

	equalTypeArguments(right)
	{
		switch (this.class.typeParameterCount) {
		case 0:
			return true;
		case 1:
			return this.typeArg0.equalsType(right.typeArg0);
		case 2:
			return this.typeArg0.equalsType(right.typeArg0) && this.typeArg1.equalsType(right.typeArg1);
		default:
			throw new Error();
		}
	}

	isAssignableFromClass(right)
	{
		return this.class.isSameOrBaseOf(right.class) && this.equalTypeArguments(right);
	}

	isAssignableFrom(right)
	{
		let rightClass;
		return (this.nullable && right.id == FuId.NULL_TYPE) || ((rightClass = right) instanceof FuClassType && this.isAssignableFromClass(rightClass));
	}

	equalsTypeInternal(that)
	{
		return this.nullable == that.nullable && this.class == that.class && this.equalTypeArguments(that);
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuClassType && !(right instanceof FuReadWriteClassType) && this.equalsTypeInternal(that);
	}

	getArraySuffix()
	{
		return this.isArray() ? "[]" : "";
	}

	getClassSuffix()
	{
		return "";
	}

	#getNullableSuffix()
	{
		return this.nullable ? "?" : "";
	}

	toString()
	{
		if (this.isArray())
			return `${this.getElementType().getBaseType()}${this.getArraySuffix()}${this.#getNullableSuffix()}${this.getElementType().getArraySuffix()}`;
		switch (this.class.typeParameterCount) {
		case 0:
			return `${this.class.name}${this.getClassSuffix()}${this.#getNullableSuffix()}`;
		case 1:
			return `${this.class.name}<${this.typeArg0}>${this.getClassSuffix()}${this.#getNullableSuffix()}`;
		case 2:
			return `${this.class.name}<${this.typeArg0}, ${this.typeArg1}>${this.getClassSuffix()}${this.#getNullableSuffix()}`;
		default:
			throw new Error();
		}
	}
}

export class FuReadWriteClassType extends FuClassType
{

	isAssignableFrom(right)
	{
		let rightClass;
		return (this.nullable && right.id == FuId.NULL_TYPE) || ((rightClass = right) instanceof FuReadWriteClassType && this.isAssignableFromClass(rightClass));
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuReadWriteClassType && !(right instanceof FuOwningType) && this.equalsTypeInternal(that);
	}

	getArraySuffix()
	{
		return this.isArray() ? "[]!" : "";
	}

	getClassSuffix()
	{
		return "!";
	}
}

export class FuOwningType extends FuReadWriteClassType
{
}

export class FuStorageType extends FuOwningType
{

	isFinal()
	{
		return this.class.id != FuId.MATCH_CLASS;
	}

	isAssignableFrom(right)
	{
		let rightClass;
		return (rightClass = right) instanceof FuStorageType && this.class == rightClass.class && this.equalTypeArguments(rightClass);
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuStorageType && this.equalsTypeInternal(that);
	}

	getClassSuffix()
	{
		return "()";
	}
}

class FuDynamicPtrType extends FuOwningType
{
	unique = false;

	isAssignableFrom(right)
	{
		let rightClass;
		return (this.nullable && right.id == FuId.NULL_TYPE) || ((rightClass = right) instanceof FuDynamicPtrType && this.isAssignableFromClass(rightClass));
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuDynamicPtrType && this.equalsTypeInternal(that);
	}

	getArraySuffix()
	{
		return this.isArray() ? "[]#" : "";
	}

	getClassSuffix()
	{
		return "#";
	}
}

export class FuArrayStorageType extends FuStorageType
{
	lengthExpr;
	length;
	ptrTaken = false;

	getBaseType()
	{
		return this.getElementType().getBaseType();
	}

	isArray()
	{
		return true;
	}

	getArraySuffix()
	{
		return `[${this.length}]`;
	}

	equalsType(right)
	{
		let that;
		return (that = right) instanceof FuArrayStorageType && this.getElementType().equalsType(that.getElementType()) && this.length == that.length;
	}

	getStorageType()
	{
		return this.getElementType().getStorageType();
	}
}

class FuStringType extends FuClassType
{

	equalsType(right)
	{
		return this == right;
	}
}

class FuStringStorageType extends FuStringType
{

	isAssignableFrom(right)
	{
		return right instanceof FuStringType;
	}

	getClassSuffix()
	{
		return "()";
	}
}

class FuPrintableType extends FuType
{

	isAssignableFrom(right)
	{
		if (right instanceof FuNumericType || right instanceof FuStringType)
			return true;
		else if (right instanceof FuClassType) {
			const klass = right;
			return klass.class.hasToString();
		}
		else
			return false;
	}
}

export class FuSystem extends FuScope
{
	constructor()
	{
		super();
		this.parent = null;
		let basePtr = FuVar.new(null, "base");
		basePtr.id = FuId.BASE_PTR;
		this.add(basePtr);
		this.#addMinMaxValue(this.intType, -2147483648n, 2147483647n);
		let intTryParseMethod = FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.INT_TRY_PARSE, "TryParse", true, FuVar.new(this.stringPtrType, "value"), FuVar.new(this.intType, "radix", this.newLiteralLong(0n)));
		this.intType.add(intTryParseMethod);
		this.add(this.intType);
		this.#uIntType.name = "uint";
		this.add(this.#uIntType);
		this.nIntType.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.N_INT_TRY_PARSE, "TryParse", true, FuVar.new(this.stringPtrType, "value"), FuVar.new(this.intType, "radix", this.newLiteralLong(0n))));
		this.add(this.nIntType);
		this.#addMinMaxValue(this.longType, -9223372036854775808n, 9223372036854775807n);
		this.longType.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.LONG_TRY_PARSE, "TryParse", true, FuVar.new(this.stringPtrType, "value"), FuVar.new(this.intType, "radix", this.newLiteralLong(0n))));
		this.add(this.longType);
		this.byteType.name = "byte";
		this.add(this.byteType);
		let sByteType = FuRangeType.new(-128, 0x7f);
		sByteType.name = "sbyte";
		this.add(sByteType);
		let shortType = FuRangeType.new(-32768, 0x7fff);
		shortType.name = "short";
		this.add(shortType);
		let ushortType = FuRangeType.new(0, 0xffff);
		ushortType.name = "ushort";
		this.add(ushortType);
		this.floatType.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.FLOAT_TRY_PARSE, "TryParse", true, FuVar.new(this.stringPtrType, "value")));
		this.add(this.floatType);
		let doubleTryParseMethod = FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.DOUBLE_TRY_PARSE, "TryParse", true, FuVar.new(this.stringPtrType, "value"));
		this.doubleType.add(doubleTryParseMethod);
		this.add(this.doubleType);
		this.add(this.boolType);
		this.#stringClass.addMethod(this.boolType, FuId.STRING_CONTAINS, "Contains", false, FuVar.new(this.stringPtrType, "value"));
		this.#stringClass.addMethod(this.boolType, FuId.STRING_ENDS_WITH, "EndsWith", false, FuVar.new(this.stringPtrType, "value"));
		this.#stringClass.addMethod(this.nIntType, FuId.STRING_INDEX_OF, "IndexOf", false, FuVar.new(this.stringPtrType, "value"), FuVar.new(this.nIntType, "startIndex", this.newLiteralLong(0n)));
		this.#stringClass.addMethod(this.nIntType, FuId.STRING_LAST_INDEX_OF, "LastIndexOf", false, FuVar.new(this.stringPtrType, "value"));
		let stringLengthProperty = FuProperty.new(this.nIntType, FuId.STRING_LENGTH, "Length");
		this.#stringClass.add(stringLengthProperty);
		this.#stringClass.addMethod(this.stringStorageType, FuId.STRING_REPLACE, "Replace", false, FuVar.new(this.stringPtrType, "oldValue"), FuVar.new(this.stringPtrType, "newValue"));
		this.#stringClass.addMethod(this.boolType, FuId.STRING_STARTS_WITH, "StartsWith", false, FuVar.new(this.stringPtrType, "value"));
		let stringSubstringMethod = FuMethod.new(this.#stringClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.stringStorageType, FuId.STRING_SUBSTRING, "Substring", false, FuVar.new(this.nIntType, "offset"), FuVar.new(this.nIntType, "length", this.newLiteralLong(-1n)));
		this.#stringClass.add(stringSubstringMethod);
		this.#stringClass.addMethod(this.stringStorageType, FuId.STRING_TO_LOWER, "ToLower", false);
		this.#stringClass.addMethod(this.stringStorageType, FuId.STRING_TO_UPPER, "ToUpper", false);
		this.stringPtrType.class = this.#stringClass;
		this.add(this.stringPtrType);
		this.stringNullablePtrType.class = this.#stringClass;
		this.stringStorageType.class = this.#stringClass;
		let arrayBinarySearchPart = FuMethod.new(null, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.nIntType, FuId.ARRAY_BINARY_SEARCH_PART, "BinarySearch", false, FuVar.new(this.#typeParam0, "value"), FuVar.new(this.nIntType, "startIndex"), FuVar.new(this.nIntType, "count"));
		this.arrayPtrClass.add(arrayBinarySearchPart);
		this.arrayPtrClass.addMethod(this.voidType, FuId.ARRAY_COPY_TO, "CopyTo", false, FuVar.new(this.nIntType, "sourceIndex"), FuVar.new(Object.assign(new FuReadWriteClassType(), { class: this.arrayPtrClass, typeArg0: this.#typeParam0 }), "destinationArray"), FuVar.new(this.nIntType, "destinationIndex"), FuVar.new(this.nIntType, "count"));
		let arrayFillPart = FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.ARRAY_FILL_PART, "Fill", true, FuVar.new(this.#typeParam0, "value"), FuVar.new(this.nIntType, "startIndex"), FuVar.new(this.nIntType, "count"));
		this.arrayPtrClass.add(arrayFillPart);
		let arraySortPart = FuMethod.new(null, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.voidType, FuId.ARRAY_SORT_PART, "Sort", true, FuVar.new(this.nIntType, "startIndex"), FuVar.new(this.nIntType, "count"));
		this.arrayPtrClass.add(arraySortPart);
		this.arrayStorageClass.parent = this.arrayPtrClass;
		this.arrayStorageClass.add(FuMethodGroup.new(FuMethod.new(this.arrayStorageClass, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.nIntType, FuId.ARRAY_BINARY_SEARCH_ALL, "BinarySearch", false, FuVar.new(this.#typeParam0, "value")), arrayBinarySearchPart));
		this.arrayStorageClass.addMethod(this.boolType, FuId.ARRAY_CONTAINS, "Contains", false, FuVar.new(this.#typeParam0, "value"));
		this.arrayStorageClass.add(FuMethodGroup.new(FuMethod.new(this.arrayStorageClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.ARRAY_FILL_ALL, "Fill", true, FuVar.new(this.#typeParam0, "value")), arrayFillPart));
		this.arrayStorageClass.add(FuProperty.new(this.nIntType, FuId.ARRAY_LENGTH, "Length"));
		this.arrayStorageClass.add(FuMethodGroup.new(FuMethod.new(this.arrayStorageClass, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.voidType, FuId.ARRAY_SORT_ALL, "Sort", true), arraySortPart));
		this.exceptionClass.isPublic = true;
		this.add(this.exceptionClass);
		let typeParam0NotFinal = Object.assign(new FuType(), { id: FuId.TYPE_PARAM0_NOT_FINAL, name: "T" });
		let typeParam0Predicate = Object.assign(new FuType(), { id: FuId.TYPE_PARAM0_PREDICATE, name: "Predicate<T>" });
		let listClass = this.#addCollection(FuId.LIST_CLASS, "List", 1, FuId.LIST_CLEAR, FuId.LIST_COUNT);
		let listAddMethod = FuMethod.new(listClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.LIST_ADD, "Add", true, FuVar.new(typeParam0NotFinal, "value"));
		listClass.add(listAddMethod);
		listClass.addMethod(this.voidType, FuId.LIST_ADD_RANGE, "AddRange", true, FuVar.new(Object.assign(new FuClassType(), { class: listClass, typeArg0: this.#typeParam0 }), "source"));
		listClass.addMethod(this.boolType, FuId.LIST_ALL, "All", false, FuVar.new(typeParam0Predicate, "predicate"));
		listClass.addMethod(this.boolType, FuId.LIST_ANY, "Any", false, FuVar.new(typeParam0Predicate, "predicate"));
		listClass.addMethod(this.boolType, FuId.LIST_CONTAINS, "Contains", false, FuVar.new(this.#typeParam0, "value"));
		listClass.addMethod(this.voidType, FuId.LIST_COPY_TO, "CopyTo", false, FuVar.new(this.nIntType, "sourceIndex"), FuVar.new(Object.assign(new FuReadWriteClassType(), { class: this.arrayPtrClass, typeArg0: this.#typeParam0 }), "destinationArray"), FuVar.new(this.nIntType, "destinationIndex"), FuVar.new(this.nIntType, "count"));
		listClass.addMethod(this.nIntType, FuId.LIST_INDEX_OF, "IndexOf", false, FuVar.new(this.#typeParam0, "value"));
		listClass.addMethod(this.voidType, FuId.LIST_INSERT, "Insert", true, FuVar.new(this.nIntType, "index"), FuVar.new(typeParam0NotFinal, "value"));
		listClass.addMethod(this.#typeParam0, FuId.LIST_LAST, "Last", false);
		listClass.addMethod(this.voidType, FuId.LIST_REMOVE_AT, "RemoveAt", true, FuVar.new(this.nIntType, "index"));
		listClass.addMethod(this.voidType, FuId.LIST_REMOVE_RANGE, "RemoveRange", true, FuVar.new(this.nIntType, "index"), FuVar.new(this.nIntType, "count"));
		listClass.add(FuMethodGroup.new(FuMethod.new(listClass, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.voidType, FuId.LIST_SORT_ALL, "Sort", true), FuMethod.new(listClass, FuVisibility.NUMERIC_ELEMENT_TYPE, FuCallType.NORMAL, this.voidType, FuId.LIST_SORT_PART, "Sort", true, FuVar.new(this.nIntType, "startIndex"), FuVar.new(this.nIntType, "count"))));
		let queueClass = this.#addCollection(FuId.QUEUE_CLASS, "Queue", 1, FuId.QUEUE_CLEAR, FuId.QUEUE_COUNT);
		queueClass.addMethod(this.#typeParam0, FuId.QUEUE_DEQUEUE, "Dequeue", true);
		queueClass.addMethod(this.voidType, FuId.QUEUE_ENQUEUE, "Enqueue", true, FuVar.new(this.#typeParam0, "value"));
		queueClass.addMethod(this.#typeParam0, FuId.QUEUE_PEEK, "Peek", false);
		let stackClass = this.#addCollection(FuId.STACK_CLASS, "Stack", 1, FuId.STACK_CLEAR, FuId.STACK_COUNT);
		stackClass.addMethod(this.#typeParam0, FuId.STACK_PEEK, "Peek", false);
		stackClass.addMethod(this.voidType, FuId.STACK_PUSH, "Push", true, FuVar.new(this.#typeParam0, "value"));
		stackClass.addMethod(this.#typeParam0, FuId.STACK_POP, "Pop", true);
		let priorityQueueClass = this.#addCollection(FuId.PRIORITY_QUEUE_CLASS, "PriorityQueue", 2, FuId.PRIORITY_QUEUE_CLEAR, FuId.PRIORITY_QUEUE_COUNT);
		priorityQueueClass.addMethod(this.#typeParam0, FuId.PRIORITY_QUEUE_DEQUEUE, "Dequeue", true);
		priorityQueueClass.addMethod(this.voidType, FuId.PRIORITY_QUEUE_ENQUEUE, "Enqueue", true, FuVar.new(this.#typeParam0, "element"), FuVar.new(this.#typeParam1, "priority"));
		priorityQueueClass.addMethod(this.#typeParam0, FuId.PRIORITY_QUEUE_PEEK, "Peek", false);
		this.#addSet(FuId.HASH_SET_CLASS, "HashSet", FuId.HASH_SET_ADD, FuId.HASH_SET_CLEAR, FuId.HASH_SET_CONTAINS, FuId.HASH_SET_COUNT, FuId.HASH_SET_REMOVE);
		this.#addSet(FuId.SORTED_SET_CLASS, "SortedSet", FuId.SORTED_SET_ADD, FuId.SORTED_SET_CLEAR, FuId.SORTED_SET_CONTAINS, FuId.SORTED_SET_COUNT, FuId.SORTED_SET_REMOVE);
		let dictionaryClass = this.#addDictionary(FuId.DICTIONARY_CLASS, "Dictionary", FuId.DICTIONARY_CLEAR, FuId.DICTIONARY_CONTAINS_KEY, FuId.DICTIONARY_COUNT, FuId.DICTIONARY_REMOVE);
		this.#addDictionary(FuId.SORTED_DICTIONARY_CLASS, "SortedDictionary", FuId.SORTED_DICTIONARY_CLEAR, FuId.SORTED_DICTIONARY_CONTAINS_KEY, FuId.SORTED_DICTIONARY_COUNT, FuId.SORTED_DICTIONARY_REMOVE);
		this.#addDictionary(FuId.ORDERED_DICTIONARY_CLASS, "OrderedDictionary", FuId.ORDERED_DICTIONARY_CLEAR, FuId.ORDERED_DICTIONARY_CONTAINS_KEY, FuId.ORDERED_DICTIONARY_COUNT, FuId.ORDERED_DICTIONARY_REMOVE);
		let textWriterClass = FuClass.new(FuCallType.NORMAL, FuId.TEXT_WRITER_CLASS, "TextWriter");
		textWriterClass.addMethod(this.voidType, FuId.TEXT_WRITER_FLUSH, "Flush", true);
		let textWriterWriteMethod = FuMethod.new(textWriterClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.TEXT_WRITER_WRITE, "Write", true, FuVar.new(this.printableType, "value"));
		textWriterClass.add(textWriterWriteMethod);
		let textWriterWriteCharMethod = FuMethod.new(textWriterClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.TEXT_WRITER_WRITE_CHAR, "WriteChar", true, FuVar.new(this.intType, "c"));
		textWriterClass.add(textWriterWriteCharMethod);
		let textWriterWriteCodePointMethod = FuMethod.new(textWriterClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.TEXT_WRITER_WRITE_CODE_POINT, "WriteCodePoint", true, FuVar.new(this.intType, "c"));
		textWriterClass.add(textWriterWriteCodePointMethod);
		textWriterClass.addMethod(this.voidType, FuId.TEXT_WRITER_WRITE_LINE, "WriteLine", true, FuVar.new(this.printableType, "value", this.newLiteralString("")));
		this.add(textWriterClass);
		let consoleClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "Console");
		consoleClass.addStaticMethod(this.stringStorageType, FuId.CONSOLE_READ_LINE, "ReadLine");
		consoleClass.addStaticMethod(this.voidType, FuId.CONSOLE_WRITE, "Write", FuVar.new(this.printableType, "value"));
		consoleClass.addStaticMethod(this.voidType, FuId.CONSOLE_WRITE_LINE, "WriteLine", FuVar.new(this.printableType, "value", this.newLiteralString("")));
		let textWriterStorage = Object.assign(new FuStorageType(), { class: textWriterClass });
		consoleClass.add(FuStaticProperty.new(textWriterStorage, FuId.CONSOLE_ERROR, "Error"));
		consoleClass.add(FuStaticProperty.new(textWriterStorage, FuId.CONSOLE_OUT, "Out"));
		this.add(consoleClass);
		let stringWriterClass = FuClass.new(FuCallType.SEALED, FuId.STRING_WRITER_CLASS, "StringWriter");
		stringWriterClass.addMethod(this.voidType, FuId.STRING_WRITER_CLEAR, "Clear", true);
		let stringWriterToStringMethod = FuMethod.new(stringWriterClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.stringPtrType, FuId.STRING_WRITER_TO_STRING, "ToString", false);
		stringWriterClass.add(stringWriterToStringMethod);
		this.add(stringWriterClass);
		stringWriterClass.parent = textWriterClass;
		let bitConverterClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "BitConverter");
		bitConverterClass.addStaticMethod(this.floatType, FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE, "Int32BitsToSingle", FuVar.new(this.intType, "value"));
		bitConverterClass.addStaticMethod(this.doubleType, FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE, "Int64BitsToDouble", FuVar.new(this.longType, "value"));
		bitConverterClass.addStaticMethod(this.intType, FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS, "SingleToInt32Bits", FuVar.new(this.floatType, "value"));
		bitConverterClass.addStaticMethod(this.longType, FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS, "DoubleToInt64Bits", FuVar.new(this.doubleType, "value"));
		this.add(bitConverterClass);
		let convertClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "Convert");
		convertClass.addStaticMethod(this.stringStorageType, FuId.CONVERT_TO_BASE64_STRING, "ToBase64String", FuVar.new(Object.assign(new FuClassType(), { class: this.arrayPtrClass, typeArg0: this.byteType }), "bytes"), FuVar.new(this.nIntType, "offset"), FuVar.new(this.nIntType, "length"));
		this.add(convertClass);
		let utf8EncodingClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "UTF8Encoding");
		utf8EncodingClass.addMethod(this.nIntType, FuId.U_T_F8_GET_BYTE_COUNT, "GetByteCount", false, FuVar.new(this.stringPtrType, "str"));
		utf8EncodingClass.add(FuMethodGroup.new(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, Object.assign(new FuClassType(), { class: this.arrayPtrClass, typeArg0: this.byteType }), FuId.U_T_F8_GET_BYTES_ALLOC, "GetBytes", false, FuVar.new(this.stringPtrType, "str")), FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.voidType, FuId.U_T_F8_GET_BYTES_COPY, "GetBytes", false, FuVar.new(this.stringPtrType, "str"), FuVar.new(Object.assign(new FuReadWriteClassType(), { class: this.arrayPtrClass, typeArg0: this.byteType }), "bytes"), FuVar.new(this.nIntType, "byteIndex"))));
		utf8EncodingClass.addMethod(this.stringStorageType, FuId.U_T_F8_GET_STRING, "GetString", false, FuVar.new(Object.assign(new FuClassType(), { class: this.arrayPtrClass, typeArg0: this.byteType }), "bytes"), FuVar.new(this.nIntType, "offset"), FuVar.new(this.nIntType, "length"));
		let encodingClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "Encoding");
		encodingClass.add(FuStaticProperty.new(utf8EncodingClass, FuId.NONE, "UTF8"));
		this.add(encodingClass);
		let environmentClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "Environment");
		environmentClass.addStaticMethod(this.stringNullablePtrType, FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE, "GetEnvironmentVariable", FuVar.new(this.stringPtrType, "name"));
		this.add(environmentClass);
		let dateTimeOffsetClass = FuClass.new(FuCallType.ABSTRACT, FuId.NONE, "DateTimeOffset");
		dateTimeOffsetClass.add(FuStaticProperty.new(Object.assign(new FuClassType(), { class: dateTimeOffsetClass }), FuId.NONE, "UtcNow"));
		dateTimeOffsetClass.addMethod(this.longType, FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS, "ToUnixTimeMilliseconds", false);
		this.add(dateTimeOffsetClass);
		this.regexOptionsEnum = this.newEnum(true);
		this.regexOptionsEnum.isPublic = true;
		this.regexOptionsEnum.id = FuId.REGEX_OPTIONS_ENUM;
		this.regexOptionsEnum.name = "RegexOptions";
		let regexOptionsNone = this.#newConstLong("None", 0n);
		FuSystem.#addEnumValue(this.regexOptionsEnum, regexOptionsNone);
		FuSystem.#addEnumValue(this.regexOptionsEnum, this.#newConstLong("IgnoreCase", 1n));
		FuSystem.#addEnumValue(this.regexOptionsEnum, this.#newConstLong("Multiline", 2n));
		FuSystem.#addEnumValue(this.regexOptionsEnum, this.#newConstLong("Singleline", 16n));
		this.add(this.regexOptionsEnum);
		let regexClass = FuClass.new(FuCallType.SEALED, FuId.REGEX_CLASS, "Regex");
		regexClass.addStaticMethod(this.stringStorageType, FuId.REGEX_ESCAPE, "Escape", FuVar.new(this.stringPtrType, "str"));
		regexClass.add(FuMethodGroup.new(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.STATIC, this.boolType, FuId.REGEX_IS_MATCH_STR, "IsMatch", false, FuVar.new(this.stringPtrType, "input"), FuVar.new(this.stringPtrType, "pattern"), FuVar.new(this.regexOptionsEnum, "options", regexOptionsNone)), FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.REGEX_IS_MATCH_REGEX, "IsMatch", false, FuVar.new(this.stringPtrType, "input"))));
		regexClass.addStaticMethod(Object.assign(new FuDynamicPtrType(), { class: regexClass }), FuId.REGEX_COMPILE, "Compile", FuVar.new(this.stringPtrType, "pattern"), FuVar.new(this.regexOptionsEnum, "options", regexOptionsNone));
		this.add(regexClass);
		let matchClass = FuClass.new(FuCallType.SEALED, FuId.MATCH_CLASS, "Match");
		matchClass.add(FuMethodGroup.new(FuMethod.new(matchClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.MATCH_FIND_STR, "Find", true, FuVar.new(this.stringPtrType, "input"), FuVar.new(this.stringPtrType, "pattern"), FuVar.new(this.regexOptionsEnum, "options", regexOptionsNone)), FuMethod.new(matchClass, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.MATCH_FIND_REGEX, "Find", true, FuVar.new(this.stringPtrType, "input"), FuVar.new(Object.assign(new FuClassType(), { class: regexClass }), "pattern"))));
		matchClass.add(FuProperty.new(this.nIntType, FuId.MATCH_START, "Start"));
		matchClass.add(FuProperty.new(this.nIntType, FuId.MATCH_END, "End"));
		matchClass.addMethod(this.stringStorageType, FuId.MATCH_GET_CAPTURE, "GetCapture", false, FuVar.new(this.#uIntType, "group"));
		matchClass.add(FuProperty.new(this.nIntType, FuId.MATCH_LENGTH, "Length"));
		matchClass.add(FuProperty.new(this.stringStorageType, FuId.MATCH_VALUE, "Value"));
		this.add(matchClass);
		let jsonElementClass = FuClass.new(FuCallType.ABSTRACT, FuId.JSON_ELEMENT_CLASS, "JsonElement");
		let jsonElementPtr = Object.assign(new FuDynamicPtrType(), { class: jsonElementClass });
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_OBJECT, "IsObject");
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_ARRAY, "IsArray");
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_STRING, "IsString");
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_NUMBER, "IsNumber");
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_BOOLEAN, "IsBoolean");
		this.#addFalseMethod(jsonElementClass, FuCallType.VIRTUAL, FuId.JSON_ELEMENT_IS_NULL, "IsNull");
		this.#addVirtualAssertFalseMethod(jsonElementClass, Object.assign(new FuClassType(), { class: dictionaryClass, typeArg0: this.stringStorageType, typeArg1: jsonElementPtr }), FuId.JSON_ELEMENT_GET_OBJECT, "GetObject");
		this.#addVirtualAssertFalseMethod(jsonElementClass, Object.assign(new FuClassType(), { class: listClass, typeArg0: jsonElementPtr }), FuId.JSON_ELEMENT_GET_ARRAY, "GetArray");
		this.#addVirtualAssertFalseMethod(jsonElementClass, this.stringPtrType, FuId.JSON_ELEMENT_GET_STRING, "GetString");
		this.#addVirtualAssertFalseMethod(jsonElementClass, this.doubleType, FuId.JSON_ELEMENT_GET_DOUBLE, "GetDouble");
		this.#addVirtualAssertFalseMethod(jsonElementClass, this.boolType, FuId.JSON_ELEMENT_GET_BOOLEAN, "GetBoolean");
		let jsonElementParseMethod = FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.STATIC, jsonElementPtr, FuId.JSON_ELEMENT_PARSE, "Parse", false);
		let jsonParserClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonParser");
		let jsonParserTryParseMethod = FuMethod.new(null, FuVisibility.INTERNAL, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), FuId.NONE, "TryParse", true);
		{
			let sParam = FuVar.new(this.stringPtrType, "s");
			jsonElementParseMethod.parameters.add(sParam);
			let methodBlock = new FuBlock();
			let parserVar = FuVar.new(Object.assign(new FuStorageType(), { class: jsonParserClass }), "parser");
			methodBlock.statements.push(parserVar);
			methodBlock.add(parserVar);
			let call = this.#newMethodCall(parserVar, jsonParserTryParseMethod);
			call.arguments_.push(FuSystem.#newSymbolReference(sParam));
			methodBlock.statements.push(Object.assign(new FuReturn(), { value: call }));
			jsonElementParseMethod.body = methodBlock;
		}
		jsonElementClass.add(jsonElementParseMethod);
		this.add(jsonElementClass);
		this.jsonClasses[0] = jsonElementClass;
		let jsonObjectClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonObject");
		let jsonObjectValueField = Object.assign(new FuField(), { visibility: FuVisibility.INTERNAL, type: Object.assign(new FuStorageType(), { class: dictionaryClass, typeArg0: this.stringStorageType, typeArg1: jsonElementPtr }), name: "Value" });
		jsonObjectClass.add(jsonObjectValueField);
		this.#addOverrideTrueMethod(jsonObjectClass, "IsObject");
		this.#addJsonGetMethod(jsonObjectClass, Object.assign(new FuClassType(), { class: dictionaryClass, typeArg0: this.stringStorageType, typeArg1: jsonElementPtr }), "GetObject", jsonObjectValueField);
		jsonObjectClass.cppFriends.add("JsonParser");
		this.add(jsonObjectClass);
		jsonObjectClass.setBaseClass(jsonElementClass);
		this.jsonClasses[1] = jsonObjectClass;
		let jsonArrayClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonArray");
		let jsonArrayValueField = Object.assign(new FuField(), { visibility: FuVisibility.INTERNAL, type: Object.assign(new FuStorageType(), { class: listClass, typeArg0: jsonElementPtr }), name: "Value" });
		jsonArrayClass.add(jsonArrayValueField);
		this.#addOverrideTrueMethod(jsonArrayClass, "IsArray");
		this.#addJsonGetMethod(jsonArrayClass, Object.assign(new FuClassType(), { class: listClass, typeArg0: jsonElementPtr }), "GetArray", jsonArrayValueField);
		jsonArrayClass.cppFriends.add("JsonParser");
		this.add(jsonArrayClass);
		jsonArrayClass.setBaseClass(jsonElementClass);
		this.jsonClasses[2] = jsonArrayClass;
		let jsonStringClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonString");
		let jsonStringValueField = Object.assign(new FuField(), { visibility: FuVisibility.INTERNAL, type: this.stringStorageType, name: "Value" });
		jsonStringClass.add(jsonStringValueField);
		this.#addOverrideTrueMethod(jsonStringClass, "IsString");
		this.#addJsonGetMethod(jsonStringClass, this.stringPtrType, "GetString", jsonStringValueField);
		jsonStringClass.cppFriends.add("JsonParser");
		this.add(jsonStringClass);
		jsonStringClass.setBaseClass(jsonElementClass);
		this.jsonClasses[3] = jsonStringClass;
		let jsonNumberClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonNumber");
		let jsonNumberValueField = Object.assign(new FuField(), { visibility: FuVisibility.INTERNAL, type: this.doubleType, name: "Value" });
		jsonNumberClass.add(jsonNumberValueField);
		this.#addOverrideTrueMethod(jsonNumberClass, "IsNumber");
		this.#addJsonGetMethod(jsonNumberClass, this.doubleType, "GetDouble", jsonNumberValueField);
		jsonNumberClass.cppFriends.add("JsonParser");
		this.add(jsonNumberClass);
		jsonNumberClass.setBaseClass(jsonElementClass);
		this.jsonClasses[4] = jsonNumberClass;
		let jsonBooleanClass = FuClass.new(FuCallType.NORMAL, FuId.NONE, "JsonBoolean");
		this.#addOverrideTrueMethod(jsonBooleanClass, "IsBoolean");
		this.#addFalseMethod(jsonBooleanClass, FuCallType.OVERRIDE, FuId.NONE, "GetBoolean");
		this.add(jsonBooleanClass);
		jsonBooleanClass.setBaseClass(jsonElementClass);
		this.jsonClasses[5] = jsonBooleanClass;
		let jsonTrueClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonTrue");
		this.#addOverrideTrueMethod(jsonTrueClass, "GetBoolean");
		this.add(jsonTrueClass);
		jsonTrueClass.setBaseClass(jsonBooleanClass);
		this.jsonClasses[6] = jsonTrueClass;
		let jsonNullClass = FuClass.new(FuCallType.SEALED, FuId.NONE, "JsonNull");
		this.#addOverrideTrueMethod(jsonNullClass, "IsNull");
		this.add(jsonNullClass);
		jsonNullClass.setBaseClass(jsonElementClass);
		this.jsonClasses[7] = jsonNullClass;
		let inputField = Object.assign(new FuField(), { visibility: FuVisibility.PRIVATE, type: this.stringPtrType, name: "Input" });
		jsonParserClass.add(inputField);
		let offsetField = Object.assign(new FuField(), { visibility: FuVisibility.PRIVATE, type: this.nIntType, name: "Offset" });
		jsonParserClass.add(offsetField);
		let inputLengthField = Object.assign(new FuField(), { visibility: FuVisibility.PRIVATE, type: this.nIntType, name: "InputLength" });
		jsonParserClass.add(inputLengthField);
		let jsonParserSkipWhitespaceMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, this.boolType, FuId.NONE, "SkipWhitespace", true);
		{
			let methodBlock = new FuBlock();
			let whileBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuWhile(), { cond: this.#newOffsetLessInputLength(offsetField, inputLengthField), body: whileBlock }));
			let switch_ = Object.assign(new FuSwitch(), { value: this.#newInputAtOffset(inputField, offsetField) });
			switch_.cases.push(new FuCase());
			let kase = switch_.cases[0];
			this.#addCaseCharValue(kase, 9);
			this.#addCaseCharValue(kase, 10);
			this.#addCaseCharValue(kase, 13);
			this.#addCaseCharValue(kase, 32);
			kase.body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch_ }));
			switch_.defaultBody.push(this.#newReturnTrue());
			whileBlock.statements.push(switch_);
			whileBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			methodBlock.statements.push(Object.assign(new FuReturn(), { value: Object.assign(new FuLiteralFalse(), { type: this.boolType }) }));
			jsonParserSkipWhitespaceMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserSkipWhitespaceMethod);
		let jsonParserParseObjectMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonObjectClass }), FuId.NONE, "ParseObject", true);
		let jsonParserParseStringMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonStringClass }), FuId.NONE, "ParseString", true);
		let jsonParserParseWhitespaceAndElementMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), FuId.NONE, "ParseWhitespaceAndElement", true);
		{
			let methodBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }), onTrue: this.#newReturnNull(), onFalse: null }));
			let resultVar = this.#newDynamicResult(jsonObjectClass);
			methodBlock.statements.push(resultVar);
			methodBlock.add(resultVar);
			let ifBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 125n }) }), onTrue: ifBlock, onFalse: null }));
			ifBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			ifBlock.statements.push(Object.assign(new FuReturn(), { value: FuSystem.#newSymbolReference(resultVar) }));
			let whileBlock = new FuBlock();
			whileBlock.setCompletesNormally(true);
			methodBlock.statements.push(Object.assign(new FuWhile(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 34n }) }), body: whileBlock }));
			let keyVar = FuVar.new(Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonStringClass }), "key", this.#newCall(jsonParserParseStringMethod));
			whileBlock.statements.push(keyVar);
			whileBlock.add(keyVar);
			whileBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: FuSystem.#newSymbolReference(keyVar), op: FuToken.EQUAL, right: Object.assign(new FuLiteralNull(), { type: this.nullType }) }), op: FuToken.COND_OR, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }), op: FuToken.COND_OR, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.NOT_EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 58n }) }) }) }), onTrue: this.#newReturnNull(), onFalse: null }));
			whileBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			let valueVar = FuVar.new(Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), "value", this.#newCall(jsonParserParseWhitespaceAndElementMethod));
			whileBlock.statements.push(valueVar);
			whileBlock.add(valueVar);
			whileBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: FuSystem.#newSymbolReference(valueVar), op: FuToken.EQUAL, right: Object.assign(new FuLiteralNull(), { type: this.nullType }) }), op: FuToken.COND_OR, right: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }) }), onTrue: this.#newReturnNull(), onFalse: null }));
			whileBlock.statements.push(Object.assign(new FuBinaryExpr(), { type: jsonElementPtr, left: Object.assign(new FuBinaryExpr(), { type: jsonElementPtr, left: FuSystem.#newMemberReference(FuSystem.#newSymbolReference(resultVar), jsonObjectValueField), op: FuToken.LEFT_BRACKET, right: FuSystem.#newMemberReference(FuSystem.#newSymbolReference(keyVar), jsonStringValueField) }), op: FuToken.ASSIGN, right: FuSystem.#newSymbolReference(valueVar) }));
			let switch_ = Object.assign(new FuSwitch(), { value: Object.assign(new FuBinaryExpr(), { type: this.intType, left: FuSystem.#newSymbolReference(inputField), op: FuToken.LEFT_BRACKET, right: Object.assign(new FuPostfixExpr(), { type: this.nIntType, inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }) }) });
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[0], 44);
			switch_.cases[0].body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch_ }));
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[1], 125);
			switch_.cases[1].body.push(Object.assign(new FuReturn(), { value: FuSystem.#newSymbolReference(resultVar) }));
			switch_.defaultBody.push(this.#newReturnNull());
			whileBlock.statements.push(switch_);
			whileBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }), onTrue: this.#newReturnNull(), onFalse: null }));
			methodBlock.statements.push(this.#newReturnNull());
			jsonParserParseObjectMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseObjectMethod);
		let jsonParserParseArrayMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonArrayClass }), FuId.NONE, "ParseArray", true);
		let jsonParserParseElementMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), FuId.NONE, "ParseElement", true);
		{
			let methodBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }), onTrue: this.#newReturnNull(), onFalse: null }));
			let resultVar = this.#newDynamicResult(jsonArrayClass);
			methodBlock.statements.push(resultVar);
			methodBlock.add(resultVar);
			let ifBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 93n }) }), onTrue: ifBlock, onFalse: null }));
			ifBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			ifBlock.statements.push(Object.assign(new FuReturn(), { value: FuSystem.#newSymbolReference(resultVar) }));
			let doWhileBlock = new FuBlock();
			doWhileBlock.setCompletesNormally(true);
			methodBlock.statements.push(Object.assign(new FuDoWhile(), { body: doWhileBlock, cond: this.#newCall(jsonParserSkipWhitespaceMethod) }));
			let elementVar = FuVar.new(Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), "element", this.#newCall(jsonParserParseElementMethod));
			doWhileBlock.statements.push(elementVar);
			doWhileBlock.add(elementVar);
			doWhileBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: FuSystem.#newSymbolReference(elementVar), op: FuToken.EQUAL, right: Object.assign(new FuLiteralNull(), { type: this.nullType }) }), op: FuToken.COND_OR, right: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(jsonParserSkipWhitespaceMethod) }) }), onTrue: this.#newReturnNull(), onFalse: null }));
			let addCall = Object.assign(new FuCallExpr(), { type: this.voidType, method: FuSystem.#newMemberReference(FuSystem.#newMemberReference(FuSystem.#newSymbolReference(resultVar), jsonArrayValueField), listAddMethod) });
			addCall.arguments_.push(FuSystem.#newSymbolReference(elementVar));
			doWhileBlock.statements.push(addCall);
			let switch_ = Object.assign(new FuSwitch(), { value: Object.assign(new FuBinaryExpr(), { type: this.intType, left: FuSystem.#newSymbolReference(inputField), op: FuToken.LEFT_BRACKET, right: Object.assign(new FuPostfixExpr(), { type: this.nIntType, inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }) }) });
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[0], 44);
			switch_.cases[0].body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch_ }));
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[1], 93);
			switch_.cases[1].body.push(Object.assign(new FuReturn(), { value: FuSystem.#newSymbolReference(resultVar) }));
			switch_.defaultBody.push(this.#newReturnNull());
			doWhileBlock.statements.push(switch_);
			methodBlock.statements.push(this.#newReturnNull());
			jsonParserParseArrayMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseArrayMethod);
		{
			let methodBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			let resultVar = FuVar.new(Object.assign(new FuStorageType(), { class: stringWriterClass }), "result");
			methodBlock.statements.push(resultVar);
			methodBlock.add(resultVar);
			let startOffsetVar = FuVar.new(this.nIntType, "startOffset", FuSystem.#newSymbolReference(offsetField));
			methodBlock.statements.push(startOffsetVar);
			methodBlock.add(startOffsetVar);
			let whileBlock = new FuBlock();
			let while_ = Object.assign(new FuWhile(), { cond: this.#newOffsetLessInputLength(offsetField, inputLengthField), body: whileBlock });
			let switch_ = Object.assign(new FuSwitch(), { value: this.#newInputAtOffset(inputField, offsetField) });
			switch_.cases.push(new FuCase());
			for (let i = 0; i < 32; i++)
				switch_.cases[0].values.push(this.newLiteralLong(BigInt(i)));
			switch_.cases[0].body.push(this.#newReturnNull());
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[1], 34);
			switch_.cases[1].body.push(this.#newWriteJsonStringPart(inputField, stringSubstringMethod, startOffsetVar, offsetField, resultVar, textWriterWriteMethod));
			let init = new FuAggregateInitializer();
			init.items.push(Object.assign(new FuBinaryExpr(), { left: FuSystem.#newSymbolReference(jsonStringValueField), op: FuToken.ASSIGN, right: this.#newMethodCall(resultVar, stringWriterToStringMethod) }));
			switch_.cases[1].body.push(Object.assign(new FuReturn(), { value: Object.assign(new FuPrefixExpr(), { type: Object.assign(new FuDynamicPtrType(), { class: jsonStringClass }), op: FuToken.NEW, inner: init }) }));
			switch_.cases.push(new FuCase());
			this.#addCaseCharValue(switch_.cases[2], 92);
			switch_.cases[2].body.push(this.#newWriteJsonStringPart(inputField, stringSubstringMethod, startOffsetVar, offsetField, resultVar, textWriterWriteMethod));
			switch_.cases[2].body.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.GREATER_OR_EQUAL, right: FuSystem.#newSymbolReference(inputLengthField) }), onTrue: this.#newReturnNull(), onFalse: null }));
			let switch2 = Object.assign(new FuSwitch(), { value: this.#newInputAtOffset(inputField, offsetField) });
			switch2.cases.push(new FuCase());
			this.#addCaseCharValue(switch2.cases[0], 34);
			this.#addCaseCharValue(switch2.cases[0], 92);
			this.#addCaseCharValue(switch2.cases[0], 47);
			switch2.cases[0].body.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(startOffsetVar), op: FuToken.ASSIGN, right: Object.assign(new FuPostfixExpr(), { type: this.nIntType, inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }) }));
			switch2.cases[0].body.push(Object.assign(new FuContinue(), { loop: while_ }));
			this.#addJsonEscape(switch2, 98, resultVar, textWriterWriteCharMethod, this.newLiteralLong(8n));
			this.#addJsonEscape(switch2, 102, resultVar, textWriterWriteCharMethod, this.newLiteralLong(12n));
			this.#addJsonEscape(switch2, 110, resultVar, textWriterWriteCharMethod, Object.assign(new FuLiteralChar(), { type: this.intType, value: 10n }));
			this.#addJsonEscape(switch2, 114, resultVar, textWriterWriteCharMethod, Object.assign(new FuLiteralChar(), { type: this.intType, value: 13n }));
			this.#addJsonEscape(switch2, 116, resultVar, textWriterWriteCharMethod, Object.assign(new FuLiteralChar(), { type: this.intType, value: 9n }));
			switch2.cases.push(new FuCase());
			this.#addCaseCharValue(switch2.cases[6], 117);
			switch2.cases[6].body.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.PLUS, right: this.newLiteralLong(5n) }), op: FuToken.GREATER_OR_EQUAL, right: FuSystem.#newSymbolReference(inputLengthField) }), onTrue: this.#newReturnNull(), onFalse: null }));
			let cVar = FuVar.new(this.intType, "c");
			switch2.cases[6].body.push(cVar);
			let substringCall = this.#newMethodCall(inputField, stringSubstringMethod);
			substringCall.arguments_.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.PLUS, right: this.newLiteralLong(1n) }));
			substringCall.arguments_.push(this.newLiteralLong(4n));
			let tryParseCall = this.#newMethodCall(cVar, intTryParseMethod);
			tryParseCall.arguments_.push(substringCall);
			tryParseCall.arguments_.push(this.newLiteralLong(16n));
			switch2.cases[6].body.push(Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: tryParseCall }), onTrue: this.#newReturnNull(), onFalse: null }));
			let writeCodePointCall = this.#newMethodCall(resultVar, textWriterWriteCodePointMethod);
			writeCodePointCall.arguments_.push(FuSystem.#newSymbolReference(cVar));
			switch2.cases[6].body.push(writeCodePointCall);
			switch2.cases[6].body.push(Object.assign(new FuBinaryExpr(), { left: FuSystem.#newSymbolReference(offsetField), op: FuToken.ADD_ASSIGN, right: this.newLiteralLong(4n) }));
			switch2.cases[6].body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch2 }));
			switch2.defaultBody.push(this.#newReturnNull());
			switch_.cases[2].body.push(switch2);
			switch_.cases[2].body.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(startOffsetVar), op: FuToken.ASSIGN, right: Object.assign(new FuPrefixExpr(), { type: this.nIntType, op: FuToken.INCREMENT, inner: FuSystem.#newSymbolReference(offsetField) }) }));
			switch_.cases[2].body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch_ }));
			switch_.defaultBody.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			switch_.defaultBody.push(Object.assign(new FuBreak(), { loopOrSwitch: switch_ }));
			whileBlock.statements.push(switch_);
			methodBlock.statements.push(while_);
			methodBlock.statements.push(this.#newReturnNull());
			jsonParserParseStringMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseStringMethod);
		let jsonParserSeeDigitMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, this.boolType, FuId.NONE, "SeeDigit", false);
		jsonParserSeeDigitMethod.body = Object.assign(new FuReturn(), { value: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newOffsetLessInputLength(offsetField, inputLengthField), op: FuToken.COND_AND, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.GREATER_OR_EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 48n }) }) }), op: FuToken.COND_AND, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.LESS_OR_EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 57n }) }) }) });
		jsonParserClass.add(jsonParserSeeDigitMethod);
		let jsonParserParseDigitsMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, this.voidType, FuId.NONE, "ParseDigits", true);
		{
			let methodBlock = new FuBlock();
			let while_ = Object.assign(new FuWhile(), { cond: this.#newCall(jsonParserSeeDigitMethod), body: Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }) });
			methodBlock.statements.push(while_);
			jsonParserParseDigitsMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseDigitsMethod);
		let jsonParserParseNumberMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonNumberClass }), FuId.NONE, "ParseNumber", true);
		{
			let methodBlock = new FuBlock();
			let startOffsetVar = FuVar.new(this.nIntType, "startOffset", FuSystem.#newSymbolReference(offsetField));
			methodBlock.statements.push(startOffsetVar);
			methodBlock.add(startOffsetVar);
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 45n }) }), onTrue: Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }), onFalse: null }));
			methodBlock.statements.push(this.#newIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.intType, left: FuSystem.#newSymbolReference(inputField), op: FuToken.LEFT_BRACKET, right: Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }) }), op: FuToken.GREATER, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 48n }) }), onTrue: this.#newCall(jsonParserParseDigitsMethod) }));
			let ifBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newOffsetLessInputLength(offsetField, inputLengthField), op: FuToken.COND_AND, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 46n }) }) }), onTrue: ifBlock, onFalse: null }));
			ifBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			ifBlock.statements.push(this.#newIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
			ifBlock.statements.push(this.#newCall(jsonParserParseDigitsMethod));
			let if2Block = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newOffsetLessInputLength(offsetField, inputLengthField), op: FuToken.COND_AND, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.intType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.OR, right: this.newLiteralLong(0x20n) }), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 101n }) }) }), onTrue: if2Block, onFalse: null }));
			if2Block.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuPrefixExpr(), { type: this.nIntType, op: FuToken.INCREMENT, inner: FuSystem.#newSymbolReference(offsetField) }), op: FuToken.LESS, right: FuSystem.#newSymbolReference(inputLengthField) }), op: FuToken.COND_AND, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 43n }) }), op: FuToken.COND_OR, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.EQUAL, right: Object.assign(new FuLiteralChar(), { type: this.intType, value: 45n }) }) }) }), onTrue: Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }), onFalse: null }));
			if2Block.statements.push(this.#newIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
			if2Block.statements.push(this.#newCall(jsonParserParseDigitsMethod));
			let dVar = FuVar.new(this.doubleType, "d");
			methodBlock.statements.push(dVar);
			methodBlock.add(dVar);
			let substringCall = this.#newMethodCall(inputField, stringSubstringMethod);
			substringCall.arguments_.push(FuSystem.#newSymbolReference(startOffsetVar));
			substringCall.arguments_.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.MINUS, right: FuSystem.#newSymbolReference(startOffsetVar) }));
			let tryParseCall = this.#newMethodCall(dVar, doubleTryParseMethod);
			tryParseCall.arguments_.push(substringCall);
			methodBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: tryParseCall }), onTrue: this.#newReturnNull(), onFalse: null }));
			let init = new FuAggregateInitializer();
			init.items.push(Object.assign(new FuBinaryExpr(), { left: FuSystem.#newSymbolReference(jsonNumberValueField), op: FuToken.ASSIGN, right: FuSystem.#newSymbolReference(dVar) }));
			methodBlock.statements.push(Object.assign(new FuReturn(), { value: Object.assign(new FuPrefixExpr(), { type: Object.assign(new FuDynamicPtrType(), { class: jsonNumberClass }), op: FuToken.NEW, inner: init }) }));
			jsonParserParseNumberMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseNumberMethod);
		let sParameter = FuVar.new(this.stringPtrType, "s");
		let jsonParserParseKeywordMethod = FuMethod.new(jsonParserClass, FuVisibility.PRIVATE, FuCallType.NORMAL, this.boolType, FuId.NONE, "ParseKeyword", true, sParameter);
		{
			let methodBlock = new FuBlock();
			let foreachBlock = new FuBlock();
			let loop = Object.assign(new FuForeach(), { collection: FuSystem.#newSymbolReference(sParameter), body: foreachBlock });
			let cVar = FuVar.new(this.intType, "c");
			loop.add(cVar);
			foreachBlock.statements.push(Object.assign(new FuIf(), { cond: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: Object.assign(new FuPrefixExpr(), { type: this.nIntType, op: FuToken.INCREMENT, inner: FuSystem.#newSymbolReference(offsetField) }), op: FuToken.GREATER_OR_EQUAL, right: FuSystem.#newSymbolReference(inputLengthField) }), op: FuToken.COND_OR, right: Object.assign(new FuBinaryExpr(), { type: this.boolType, left: this.#newInputAtOffset(inputField, offsetField), op: FuToken.NOT_EQUAL, right: FuSystem.#newSymbolReference(cVar) }) }), onTrue: this.#newReturnFalse(), onFalse: null }));
			methodBlock.statements.push(loop);
			methodBlock.statements.push(Object.assign(new FuPostfixExpr(), { inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }));
			methodBlock.statements.push(this.#newReturnTrue());
			jsonParserParseKeywordMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseKeywordMethod);
		{
			let methodBlock = new FuBlock();
			let switch_ = Object.assign(new FuSwitch(), { value: this.#newInputAtOffset(inputField, offsetField) });
			this.#addParseJsonType(switch_, 123, jsonParserParseObjectMethod);
			this.#addParseJsonType(switch_, 91, jsonParserParseArrayMethod);
			this.#addParseJsonType(switch_, 34, jsonParserParseStringMethod);
			this.#addParseJsonType(switch_, 45, jsonParserParseNumberMethod);
			this.#addParseJsonKeyword(switch_, "true", jsonParserParseKeywordMethod, jsonTrueClass);
			this.#addParseJsonKeyword(switch_, "false", jsonParserParseKeywordMethod, jsonBooleanClass);
			this.#addParseJsonKeyword(switch_, "null", jsonParserParseKeywordMethod, jsonNullClass);
			switch_.defaultBody.push(this.#newReturnNull());
			methodBlock.statements.push(switch_);
			jsonParserParseElementMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserParseElementMethod);
		jsonParserParseWhitespaceAndElementMethod.body = Object.assign(new FuReturn(), { value: Object.assign(new FuSelectExpr(), { cond: this.#newCall(jsonParserSkipWhitespaceMethod), onTrue: this.#newCall(jsonParserParseElementMethod), onFalse: Object.assign(new FuLiteralNull(), { type: this.nullType }) }) });
		jsonParserClass.add(jsonParserParseWhitespaceAndElementMethod);
		{
			let sParam = FuVar.new(this.stringPtrType, "s");
			jsonParserTryParseMethod.parameters.add(sParam);
			let methodBlock = new FuBlock();
			methodBlock.statements.push(Object.assign(new FuBinaryExpr(), { type: this.stringPtrType, left: FuSystem.#newSymbolReference(inputField), op: FuToken.ASSIGN, right: FuSystem.#newSymbolReference(sParam) }));
			methodBlock.statements.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.ASSIGN, right: this.newLiteralLong(0n) }));
			methodBlock.statements.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: FuSystem.#newSymbolReference(inputLengthField), op: FuToken.ASSIGN, right: FuSystem.#newMemberReference(FuSystem.#newSymbolReference(sParam), stringLengthProperty) }));
			let resultVar = FuVar.new(Object.assign(new FuDynamicPtrType(), { nullable: true, class: jsonElementClass }), "result", this.#newCall(jsonParserParseWhitespaceAndElementMethod));
			methodBlock.statements.push(resultVar);
			methodBlock.statements.push(Object.assign(new FuReturn(), { value: Object.assign(new FuSelectExpr(), { cond: this.#newCall(jsonParserSkipWhitespaceMethod), onTrue: Object.assign(new FuLiteralNull(), { type: this.nullType }), onFalse: FuSystem.#newSymbolReference(resultVar) }) }));
			jsonParserTryParseMethod.body = methodBlock;
		}
		jsonParserClass.add(jsonParserTryParseMethod);
		jsonParserClass.cppFriends.add("JsonElement");
		this.add(jsonParserClass);
		this.jsonClasses[8] = jsonParserClass;
		let numericType = Object.assign(new FuNumericType(), { id: FuId.NUMERIC_TYPE, name: "numeric" });
		let floatingType = Object.assign(new FuFloatingType(), { id: FuId.FLOATING_TYPE, name: "float" });
		let floatIntType = Object.assign(new FuFloatingType(), { id: FuId.FLOAT_INT_TYPE, name: "float" });
		let mathClass = FuClass.new(FuCallType.STATIC, FuId.NONE, "Math");
		mathClass.addStaticMethod(numericType, FuId.MATH_ABS, "Abs", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Acos", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Asin", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Atan", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Atan2", FuVar.new(this.doubleType, "y"), FuVar.new(this.doubleType, "x"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Cbrt", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatIntType, FuId.MATH_CEILING, "Ceiling", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(numericType, FuId.MATH_CLAMP, "Clamp", FuVar.new(this.doubleType, "value"), FuVar.new(this.doubleType, "min"), FuVar.new(this.doubleType, "max"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Cos", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Cosh", FuVar.new(this.doubleType, "a"));
		mathClass.add(this.#newConstDouble("E", 2.718281828459045));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Exp", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatIntType, FuId.MATH_METHOD, "Floor", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_FUSED_MULTIPLY_ADD, "FusedMultiplyAdd", FuVar.new(this.doubleType, "x"), FuVar.new(this.doubleType, "y"), FuVar.new(this.doubleType, "z"));
		mathClass.addStaticMethod(this.boolType, FuId.MATH_IS_FINITE, "IsFinite", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(this.boolType, FuId.MATH_IS_INFINITY, "IsInfinity", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(this.boolType, FuId.MATH_IS_NA_N, "IsNaN", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Log", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_LOG2, "Log2", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Log10", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(numericType, FuId.MATH_MAX, "Max", FuVar.new(this.doubleType, "a"), FuVar.new(this.doubleType, "b"));
		mathClass.addStaticMethod(numericType, FuId.MATH_MIN, "Min", FuVar.new(this.doubleType, "a"), FuVar.new(this.doubleType, "b"));
		mathClass.add(FuStaticProperty.new(this.floatType, FuId.MATH_NA_N, "NaN"));
		mathClass.add(FuStaticProperty.new(this.floatType, FuId.MATH_NEGATIVE_INFINITY, "NegativeInfinity"));
		mathClass.add(this.#newConstDouble("PI", 3.141592653589793));
		mathClass.add(FuStaticProperty.new(this.floatType, FuId.MATH_POSITIVE_INFINITY, "PositiveInfinity"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Pow", FuVar.new(this.doubleType, "x"), FuVar.new(this.doubleType, "y"));
		mathClass.addStaticMethod(floatIntType, FuId.MATH_ROUND, "Round", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Sin", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Sinh", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_SQRT, "Sqrt", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Tan", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatingType, FuId.MATH_METHOD, "Tanh", FuVar.new(this.doubleType, "a"));
		mathClass.addStaticMethod(floatIntType, FuId.MATH_TRUNCATE, "Truncate", FuVar.new(this.doubleType, "a"));
		this.add(mathClass);
		let lockClass = FuClass.new(FuCallType.SEALED, FuId.LOCK_CLASS, "Lock");
		this.add(lockClass);
		this.lockPtrType.class = lockClass;
	}
	voidType = Object.assign(new FuType(), { id: FuId.VOID_TYPE, name: "void" });
	nullType = Object.assign(new FuType(), { id: FuId.NULL_TYPE, name: "null", nullable: true });
	#typeParam0 = Object.assign(new FuType(), { id: FuId.TYPE_PARAM0, name: "T" });
	#typeParam1 = Object.assign(new FuType(), { id: FuId.TYPE_PARAM1, name: "T" });
	intType = Object.assign(new FuIntegerType(), { id: FuId.INT_TYPE, name: "int" });
	#uIntType = FuRangeType.new(0, 2147483647);
	nIntType = Object.assign(new FuIntegerType(), { id: FuId.N_INT_TYPE, name: "nint" });
	longType = Object.assign(new FuIntegerType(), { id: FuId.LONG_TYPE, name: "long" });
	byteType = FuRangeType.new(0, 0xff);
	floatType = Object.assign(new FuFloatingType(), { id: FuId.FLOAT_TYPE, name: "float" });
	doubleType = Object.assign(new FuFloatingType(), { id: FuId.DOUBLE_TYPE, name: "double" });
	charType = FuRangeType.new(-128, 0xffff);
	boolType = Object.assign(new FuEnum(), { id: FuId.BOOL_TYPE, name: "bool" });
	#stringClass = FuClass.new(FuCallType.NORMAL, FuId.STRING_CLASS, "string");
	stringPtrType = Object.assign(new FuStringType(), { id: FuId.STRING_PTR_TYPE, name: "string" });
	stringNullablePtrType = Object.assign(new FuStringType(), { id: FuId.STRING_PTR_TYPE, name: "string", nullable: true });
	stringStorageType = Object.assign(new FuStringStorageType(), { id: FuId.STRING_STORAGE_TYPE });
	printableType = Object.assign(new FuPrintableType(), { name: "printable" });
	arrayPtrClass = FuClass.new(FuCallType.NORMAL, FuId.ARRAY_PTR_CLASS, "ArrayPtr", 1);
	arrayStorageClass = FuClass.new(FuCallType.NORMAL, FuId.ARRAY_STORAGE_CLASS, "ArrayStorage", 1);
	exceptionClass = FuClass.new(FuCallType.NORMAL, FuId.EXCEPTION_CLASS, "Exception");
	regexOptionsEnum;
	lockPtrType = new FuReadWriteClassType();
	jsonClasses = new Array(9);

	newLiteralLong(value, loc = 0)
	{
		let type = value >= -2147483648 && value <= 2147483647 ? FuRangeType.new(Number(value), Number(value)) : this.longType;
		return Object.assign(new FuLiteralLong(), { loc: loc, type: type, value: value });
	}

	newLiteralHex(value, loc)
	{
		let type = value >= -2147483648 && value <= 2147483647 ? FuRangeType.new(Number(value), Number(value)) : this.longType;
		return Object.assign(new FuLiteralHex(), { loc: loc, type: type, value: value });
	}

	newLiteralString(value, loc = 0)
	{
		return Object.assign(new FuLiteralString(), { loc: loc, type: this.stringPtrType, value: value });
	}

	promoteIntegerTypes(left, right)
	{
		return left == this.longType || right == this.longType ? this.longType : left == this.nIntType || right == this.nIntType ? this.nIntType : this.intType;
	}

	promoteFloatingTypes(left, right)
	{
		if (left.id == FuId.DOUBLE_TYPE || right.id == FuId.DOUBLE_TYPE)
			return this.doubleType;
		if (left.id == FuId.FLOAT_TYPE || right.id == FuId.FLOAT_TYPE || left.id == FuId.FLOAT_INT_TYPE || right.id == FuId.FLOAT_INT_TYPE)
			return this.floatType;
		return null;
	}

	promoteNumericTypes(left, right)
	{
		let result = this.promoteFloatingTypes(left, right);
		return result != null ? result : this.promoteIntegerTypes(left, right);
	}

	newEnum(flags)
	{
		let enu = flags ? new FuEnumFlags() : new FuEnum();
		enu.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.STATIC, enu, FuId.ENUM_FROM_INT, "FromInt", false, FuVar.new(this.intType, "value")));
		enu.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.intType, FuId.ENUM_TO_INT, "ToInt", false));
		if (flags)
			enu.add(FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.NORMAL, this.boolType, FuId.ENUM_HAS_FLAG, "HasFlag", false, FuVar.new(enu, "flag")));
		return enu;
	}

	#addCollection(id, name, typeParameterCount, clearId, countId)
	{
		let result = FuClass.new(FuCallType.NORMAL, id, name, typeParameterCount);
		result.addMethod(this.voidType, clearId, "Clear", true);
		result.add(FuProperty.new(this.nIntType, countId, "Count"));
		this.add(result);
		return result;
	}

	#addSet(id, name, addId, clearId, containsId, countId, removeId)
	{
		let set = this.#addCollection(id, name, 1, clearId, countId);
		set.addMethod(this.voidType, addId, "Add", true, FuVar.new(this.#typeParam0, "value"));
		set.addMethod(this.boolType, containsId, "Contains", false, FuVar.new(this.#typeParam0, "value"));
		set.addMethod(this.voidType, removeId, "Remove", true, FuVar.new(this.#typeParam0, "value"));
	}

	#addDictionary(id, name, clearId, containsKeyId, countId, removeId)
	{
		let dict = this.#addCollection(id, name, 2, clearId, countId);
		dict.add(FuMethod.new(dict, FuVisibility.FINAL_VALUE_TYPE, FuCallType.NORMAL, this.voidType, FuId.DICTIONARY_ADD, "Add", true, FuVar.new(this.#typeParam0, "key")));
		dict.addMethod(this.boolType, containsKeyId, "ContainsKey", false, FuVar.new(this.#typeParam0, "key"));
		dict.addMethod(this.voidType, removeId, "Remove", true, FuVar.new(this.#typeParam0, "key"));
		return dict;
	}

	static #addEnumValue(enu, value)
	{
		value.type = enu;
		enu.add(value);
	}

	#newConstLong(name, value)
	{
		let result = Object.assign(new FuConst(), { visibility: FuVisibility.PUBLIC, name: name, value: this.newLiteralLong(value), visitStatus: FuVisitStatus.DONE });
		result.type = result.value.type;
		return result;
	}

	#newConstDouble(name, value)
	{
		return Object.assign(new FuConst(), { visibility: FuVisibility.PUBLIC, name: name, value: Object.assign(new FuLiteralDouble(), { value: value, type: this.doubleType }), type: this.doubleType, visitStatus: FuVisitStatus.DONE });
	}

	#addMinMaxValue(target, min, max)
	{
		target.add(this.#newConstLong("MinValue", min));
		target.add(this.#newConstLong("MaxValue", max));
	}

	#newReturnFalse()
	{
		return Object.assign(new FuReturn(), { value: Object.assign(new FuLiteralFalse(), { type: this.boolType }) });
	}

	#newReturnTrue()
	{
		return Object.assign(new FuReturn(), { value: Object.assign(new FuLiteralTrue(), { type: this.boolType }) });
	}

	#newReturnNull()
	{
		return Object.assign(new FuReturn(), { value: Object.assign(new FuLiteralNull(), { type: this.nullType }) });
	}

	#addFalseMethod(klass, callType, id, name)
	{
		let method = FuMethod.new(klass, FuVisibility.PUBLIC, callType, this.boolType, id, name, false);
		method.body = this.#newReturnFalse();
		klass.add(method);
	}

	#addVirtualAssertFalseMethod(klass, type, id, name)
	{
		let method = FuMethod.new(null, FuVisibility.PUBLIC, FuCallType.VIRTUAL, type, id, name, false);
		let block = new FuBlock();
		block.statements.push(Object.assign(new FuAssert(), { cond: Object.assign(new FuLiteralFalse(), { type: this.boolType }) }));
		method.body = block;
		klass.add(method);
	}

	#addOverrideTrueMethod(klass, name)
	{
		let method = FuMethod.new(klass, FuVisibility.PUBLIC, FuCallType.OVERRIDE, this.boolType, FuId.NONE, name, false);
		method.body = this.#newReturnTrue();
		klass.add(method);
	}

	static #newSymbolReference(symbol)
	{
		return Object.assign(new FuSymbolReference(), { type: symbol.type, name: symbol.name, symbol: symbol });
	}

	static #newMemberReference(left, member)
	{
		return Object.assign(new FuSymbolReference(), { left: left, type: member.type, name: member.name, symbol: member });
	}

	#newCall(method)
	{
		return Object.assign(new FuCallExpr(), { type: method.type, method: FuSystem.#newSymbolReference(method) });
	}

	#newMethodCall(obj, method)
	{
		return Object.assign(new FuCallExpr(), { type: method.type, method: FuSystem.#newMemberReference(FuSystem.#newSymbolReference(obj), method) });
	}

	#addJsonGetMethod(klass, type, name, valueField)
	{
		let method = FuMethod.new(klass, FuVisibility.PUBLIC, FuCallType.OVERRIDE, type, FuId.NONE, name, false);
		method.body = Object.assign(new FuReturn(), { value: FuSystem.#newSymbolReference(valueField) });
		klass.add(method);
	}

	#newOffsetLessInputLength(offsetField, inputLengthField)
	{
		return Object.assign(new FuBinaryExpr(), { type: this.boolType, left: FuSystem.#newSymbolReference(offsetField), op: FuToken.LESS, right: FuSystem.#newSymbolReference(inputLengthField) });
	}

	#newInputAtOffset(inputField, offsetField)
	{
		return Object.assign(new FuBinaryExpr(), { type: this.intType, left: FuSystem.#newSymbolReference(inputField), op: FuToken.LEFT_BRACKET, right: FuSystem.#newSymbolReference(offsetField) });
	}

	#addCaseCharValue(kase, value)
	{
		kase.values.push(Object.assign(new FuLiteralChar(), { type: this.intType, value: BigInt(value) }));
	}

	#newDynamicResult(klass)
	{
		let type = Object.assign(new FuDynamicPtrType(), { class: klass });
		return FuVar.new(type, "result", Object.assign(new FuPrefixExpr(), { type: type, op: FuToken.NEW, inner: null }));
	}

	#newWriteJsonStringPart(inputField, stringSubstringMethod, startOffsetVar, offsetField, resultVar, textWriterWriteMethod)
	{
		let substringCall = this.#newMethodCall(inputField, stringSubstringMethod);
		substringCall.arguments_.push(FuSystem.#newSymbolReference(startOffsetVar));
		substringCall.arguments_.push(Object.assign(new FuBinaryExpr(), { type: this.nIntType, left: Object.assign(new FuPostfixExpr(), { type: this.nIntType, inner: FuSystem.#newSymbolReference(offsetField), op: FuToken.INCREMENT }), op: FuToken.MINUS, right: FuSystem.#newSymbolReference(startOffsetVar) }));
		let writeCall = this.#newMethodCall(resultVar, textWriterWriteMethod);
		writeCall.arguments_.push(substringCall);
		return writeCall;
	}

	#addJsonEscape(switch2, c, resultVar, textWriterWriteCharMethod, literal)
	{
		switch2.cases.push(new FuCase());
		let kase = switch2.cases.at(-1);
		this.#addCaseCharValue(kase, c);
		let call = this.#newMethodCall(resultVar, textWriterWriteCharMethod);
		call.arguments_.push(literal);
		kase.body.push(call);
		kase.body.push(Object.assign(new FuBreak(), { loopOrSwitch: switch2 }));
	}

	#newIfNotSeeDigitReturnNull(seeDigitMethod)
	{
		return Object.assign(new FuIf(), { cond: Object.assign(new FuPrefixExpr(), { type: this.boolType, op: FuToken.EXCLAMATION_MARK, inner: this.#newCall(seeDigitMethod) }), onTrue: this.#newReturnNull(), onFalse: null });
	}

	#addParseJsonType(switch_, c, method)
	{
		switch_.cases.push(new FuCase());
		let kase = switch_.cases.at(-1);
		this.#addCaseCharValue(kase, c);
		if (c == 45) {
			for (c = 48; c <= 57; c++)
				this.#addCaseCharValue(kase, c);
		}
		kase.body.push(Object.assign(new FuReturn(), { value: this.#newCall(method) }));
	}

	#addParseJsonKeyword(switch_, keyword, parseKeywordMethod, klass)
	{
		switch_.cases.push(new FuCase());
		let kase = switch_.cases.at(-1);
		this.#addCaseCharValue(kase, keyword.charCodeAt(0));
		let call = this.#newCall(parseKeywordMethod);
		call.arguments_.push(this.newLiteralString(keyword.substring(1)));
		kase.body.push(Object.assign(new FuReturn(), { value: Object.assign(new FuSelectExpr(), { cond: call, onTrue: Object.assign(new FuPrefixExpr(), { type: Object.assign(new FuDynamicPtrType(), { class: klass }), op: FuToken.NEW, inner: null }), onFalse: Object.assign(new FuLiteralNull(), { type: this.nullType }) }) }));
	}

	static new()
	{
		return new FuSystem();
	}
}

class FuSourceFile
{
	filename;
	line;
}

export class FuProgram extends FuScope
{
	system;
	topLevelNatives = [];
	classes = [];
	main = null;
	resources = {};
	regexOptionsEnum = false;
	lineLocs = [];
	sourceFiles = [];

	init(parent, system, host)
	{
		this.parent = parent;
		this.system = system;
		host.program = this;
	}

	getLine(loc)
	{
		let l = 0;
		let r = this.lineLocs.length - 1;
		while (l < r) {
			let m = (l + r + 1) >> 1;
			if (loc < this.lineLocs[m])
				r = m - 1;
			else
				l = m;
		}
		return l;
	}

	getSourceFile(line)
	{
		let l = 0;
		let r = this.sourceFiles.length - 1;
		while (l < r) {
			let m = (l + r + 1) >> 1;
			if (line < this.sourceFiles[m].line)
				r = m - 1;
			else
				l = m;
		}
		return this.sourceFiles[l];
	}

	findImplementations(symbol)
	{
		const locs = [];
		if (symbol == null) {
		}
		else if (symbol instanceof FuClass) {
			const klass = symbol;
			for (const subclass of this.classes) {
				if (subclass.loc > 0 && klass.isSameOrBaseOf(subclass))
					locs.push(subclass.loc);
			}
		}
		else if (symbol instanceof FuMethod) {
			let methodClass = symbol.parent;
			for (const subclass of this.classes) {
				if (methodClass.isSameOrBaseOf(subclass) && subclass.contains(symbol)) {
					let loc = subclass.tryLookup(symbol.name, false).loc;
					if (loc > 0)
						locs.push(loc);
				}
			}
		}
		else {
			if (symbol.loc > 0)
				locs.push(symbol.loc);
		}
		return locs;
	}
}

export class FuParser extends FuLexer
{
	#xcrementParent = null;
	#currentLoop = null;
	#currentLoopOrSwitch = null;
	#findNameFilename;
	#findNameLine = -1;
	#findNameColumn;
	#foundName = null;

	findName(filename, line, column)
	{
		this.#findNameFilename = filename;
		this.#findNameLine = line;
		this.#findNameColumn = column;
		this.#foundName = null;
	}

	getFoundDefinition()
	{
		return this.#foundName == null ? null : this.#foundName.getSymbol();
	}

	#docParseLine(para)
	{
		if (para.children.length > 0)
			para.children.push(new FuDocLine());
		this.lexemeOffset = this.charOffset;
		for (let lastNonWhitespace = 0;;) {
			switch (this.peekChar()) {
			case -1:
			case 10:
			case 13:
				para.children.push(Object.assign(new FuDocText(), { text: this.getLexeme() }));
				return lastNonWhitespace == 46;
			case 9:
			case 32:
				this.readChar();
				break;
			case 96:
				if (this.charOffset > this.lexemeOffset)
					para.children.push(Object.assign(new FuDocText(), { text: this.getLexeme() }));
				this.readChar();
				this.lexemeOffset = this.charOffset;
				for (;;) {
					let c = this.peekChar();
					if (c == 96) {
						para.children.push(Object.assign(new FuDocCode(), { text: this.getLexeme() }));
						this.readChar();
						break;
					}
					if (c < 0 || c == 10) {
						this.reportError("Unterminated code in documentation comment");
						break;
					}
					this.readChar();
				}
				this.lexemeOffset = this.charOffset;
				lastNonWhitespace = 96;
				break;
			default:
				lastNonWhitespace = this.readChar();
				break;
			}
		}
	}

	#docParsePara(para)
	{
		do {
			this.#docParseLine(para);
			this.nextToken();
		}
		while (this.see(FuToken.DOC_REGULAR));
	}

	#parseDoc()
	{
		if (!this.see(FuToken.DOC_REGULAR))
			return null;
		let doc = new FuCodeDoc();
		let period;
		do {
			period = this.#docParseLine(doc.summary);
			this.nextToken();
		}
		while (!period && this.see(FuToken.DOC_REGULAR));
		for (;;) {
			switch (this.currentToken) {
			case FuToken.DOC_REGULAR:
				let para = new FuDocPara();
				this.#docParsePara(para);
				doc.details.push(para);
				break;
			case FuToken.DOC_BULLET:
				let list = new FuDocList();
				do {
					list.items.push(new FuDocPara());
					this.#docParsePara(list.items.at(-1));
				}
				while (this.see(FuToken.DOC_BULLET));
				doc.details.push(list);
				break;
			case FuToken.DOC_BLANK:
				this.nextToken();
				break;
			default:
				return doc;
			}
		}
	}

	#checkXcrementParent()
	{
		if (this.#xcrementParent != null) {
			let op = this.see(FuToken.INCREMENT) ? "++" : "--";
			this.reportError(`${op} not allowed on the right side of ${this.#xcrementParent}`);
		}
	}

	#parseDouble()
	{
		let d;
		if (!(() => { const fuparsed = parseFloat(this.getLexeme().replaceAll("_", "")); d = isNaN(fuparsed) ? 0 : fuparsed; return !isNaN(fuparsed); })())
			this.reportError("Invalid floating-point number");
		let result = Object.assign(new FuLiteralDouble(), { loc: this.tokenLoc, type: this.host.program.system.doubleType, value: d });
		this.nextToken();
		return result;
	}

	#seeDigit()
	{
		let c = this.peekChar();
		return c >= 48 && c <= 57;
	}

	#parseInterpolatedString()
	{
		let result = Object.assign(new FuInterpolatedString(), { loc: this.tokenLoc });
		do {
			let prefix = this.stringValue;
			this.nextToken();
			let arg = this.#parseExpr();
			let width = this.eat(FuToken.COMMA) ? this.#parseExpr() : null;
			let format = 32;
			let precision = -1;
			if (this.see(FuToken.COLON)) {
				format = this.readChar();
				if (this.#seeDigit()) {
					precision = this.readChar() - 48;
					if (this.#seeDigit())
						precision = precision * 10 + this.readChar() - 48;
				}
				this.nextToken();
			}
			result.addPart(prefix, arg, width, format, precision);
			this.check(FuToken.RIGHT_BRACE);
		}
		while (this.readString(true) == FuToken.INTERPOLATED_STRING);
		result.suffix = this.stringValue;
		this.nextToken();
		return result;
	}

	#parseParenthesized()
	{
		this.expect(FuToken.LEFT_PARENTHESIS);
		let result = this.#parseExpr();
		this.expect(FuToken.RIGHT_PARENTHESIS);
		return result;
	}

	#isFindName()
	{
		let file = this.host.program.sourceFiles.at(-1);
		if (this.host.program.lineLocs.length - file.line - 1 == this.#findNameLine && file.filename == this.#findNameFilename) {
			let loc = this.host.program.lineLocs.at(-1) + this.#findNameColumn;
			return loc >= this.tokenLoc && loc <= this.loc;
		}
		return false;
	}

	#parseName(result)
	{
		if (this.#isFindName())
			this.#foundName = result;
		result.loc = this.tokenLoc;
		result.name = this.stringValue;
		return this.expect(FuToken.ID);
	}

	#parseCollection(result, closing)
	{
		if (!this.see(closing)) {
			do
				result.push(this.#parseExpr());
			while (this.eat(FuToken.COMMA));
		}
		this.expectOrSkip(closing);
	}

	#parsePrimaryExpr(type = false, new_ = false)
	{
		let result;
		switch (this.currentToken) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			this.#checkXcrementParent();
			return Object.assign(new FuPrefixExpr(), { loc: this.tokenLoc, op: this.nextToken(), inner: this.#parsePrimaryExpr() });
		case FuToken.MINUS:
		case FuToken.TILDE:
		case FuToken.EXCLAMATION_MARK:
			return Object.assign(new FuPrefixExpr(), { loc: this.tokenLoc, op: this.nextToken(), inner: this.#parsePrimaryExpr() });
		case FuToken.NEW:
			let newResult = Object.assign(new FuPrefixExpr(), { loc: this.tokenLoc, op: this.nextToken() });
			result = this.#parsePrimaryExpr(true, true);
			if (this.eat(FuToken.LEFT_BRACE))
				result = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: result, op: FuToken.LEFT_BRACE, right: this.#parseObjectLiteral() });
			newResult.inner = result;
			result = newResult;
			break;
		case FuToken.LITERAL_LONG:
			result = this.host.program.system.newLiteralLong(this.longValue, this.tokenLoc);
			this.nextToken();
			break;
		case FuToken.LITERAL_HEX:
			result = this.host.program.system.newLiteralHex(this.longValue, this.tokenLoc);
			this.nextToken();
			break;
		case FuToken.LITERAL_DOUBLE:
			result = this.#parseDouble();
			break;
		case FuToken.LITERAL_CHAR:
			result = FuLiteralChar.new(Number(this.longValue), this.tokenLoc);
			this.nextToken();
			break;
		case FuToken.LITERAL_STRING:
			result = this.host.program.system.newLiteralString(this.stringValue, this.tokenLoc);
			this.nextToken();
			break;
		case FuToken.FALSE:
			result = Object.assign(new FuLiteralFalse(), { loc: this.tokenLoc, type: this.host.program.system.boolType });
			this.nextToken();
			break;
		case FuToken.TRUE:
			result = Object.assign(new FuLiteralTrue(), { loc: this.tokenLoc, type: this.host.program.system.boolType });
			this.nextToken();
			break;
		case FuToken.NULL:
			result = Object.assign(new FuLiteralNull(), { loc: this.tokenLoc, type: this.host.program.system.nullType });
			this.nextToken();
			break;
		case FuToken.INTERPOLATED_STRING:
			result = this.#parseInterpolatedString();
			break;
		case FuToken.LEFT_PARENTHESIS:
			result = this.#parseParenthesized();
			break;
		case FuToken.ID:
			let symbol = new FuSymbolReference();
			this.#parseName(symbol);
			if (this.eat(FuToken.FAT_ARROW)) {
				let lambda = Object.assign(new FuLambdaExpr(), { loc: symbol.loc });
				lambda.add(FuVar.new(null, symbol.name));
				lambda.body = this.#parseExpr();
				return lambda;
			}
			if (type && this.eat(FuToken.LESS)) {
				let typeArgs = Object.assign(new FuAggregateInitializer(), { loc: this.tokenLoc });
				let saveTypeArg = this.parsingTypeArg;
				this.parsingTypeArg = true;
				do
					typeArgs.items.push(this.#parseType());
				while (this.eat(FuToken.COMMA));
				this.expect(FuToken.RIGHT_ANGLE);
				this.parsingTypeArg = saveTypeArg;
				symbol.left = typeArgs;
			}
			result = symbol;
			break;
		case FuToken.RESOURCE:
			let loc = this.tokenLoc;
			this.nextToken();
			if (this.eat(FuToken.LESS) && this.stringValue == "byte" && this.eat(FuToken.ID) && this.eat(FuToken.LEFT_BRACKET) && this.eat(FuToken.RIGHT_BRACKET) && this.eat(FuToken.GREATER))
				result = Object.assign(new FuPrefixExpr(), { loc: loc, op: FuToken.RESOURCE, inner: this.#parseParenthesized() });
			else {
				this.reportError("Expected 'resource<byte[]>'");
				result = null;
			}
			break;
		default:
			this.reportError("Invalid expression");
			result = null;
			break;
		}
		for (;;) {
			switch (this.currentToken) {
			case FuToken.DOT:
				if (new_)
					return result;
				this.nextToken();
				let path = Object.assign(new FuSymbolReference(), { left: result });
				this.#parseName(path);
				result = path;
				break;
			case FuToken.LEFT_PARENTHESIS:
				this.nextToken();
				let method;
				if ((method = result) instanceof FuSymbolReference) {
					let call = Object.assign(new FuCallExpr(), { loc: this.tokenLoc, method: method });
					this.#parseCollection(call.arguments_, FuToken.RIGHT_PARENTHESIS);
					result = call;
				}
				else
					this.reportError("Expected a method");
				break;
			case FuToken.LEFT_BRACKET:
				result = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: result, op: this.nextToken(), right: this.see(FuToken.RIGHT_BRACKET) ? null : this.#parseExpr() });
				this.expect(FuToken.RIGHT_BRACKET);
				break;
			case FuToken.INCREMENT:
			case FuToken.DECREMENT:
				this.#checkXcrementParent();
				result = Object.assign(new FuPostfixExpr(), { loc: this.tokenLoc, inner: result, op: this.nextToken() });
				break;
			case FuToken.EXCLAMATION_MARK:
			case FuToken.HASH:
				result = Object.assign(new FuPostfixExpr(), { loc: this.tokenLoc, inner: result, op: this.nextToken() });
				break;
			case FuToken.QUESTION_MARK:
				if (!type)
					return result;
				result = Object.assign(new FuPostfixExpr(), { loc: this.tokenLoc, inner: result, op: this.nextToken() });
				break;
			default:
				return result;
			}
		}
	}

	#parseMulExpr()
	{
		let left = this.#parsePrimaryExpr();
		for (;;) {
			switch (this.currentToken) {
			case FuToken.ASTERISK:
			case FuToken.SLASH:
			case FuToken.MOD:
				left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parsePrimaryExpr() });
				break;
			default:
				return left;
			}
		}
	}

	#parseAddExpr()
	{
		let left = this.#parseMulExpr();
		while (this.see(FuToken.PLUS) || this.see(FuToken.MINUS))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseMulExpr() });
		return left;
	}

	#parseShiftExpr()
	{
		let left = this.#parseAddExpr();
		while (this.see(FuToken.SHIFT_LEFT) || this.see(FuToken.SHIFT_RIGHT))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseAddExpr() });
		return left;
	}

	#parseRelExpr()
	{
		let left = this.#parseShiftExpr();
		for (;;) {
			switch (this.currentToken) {
			case FuToken.LESS:
			case FuToken.LESS_OR_EQUAL:
			case FuToken.GREATER:
			case FuToken.GREATER_OR_EQUAL:
				left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseShiftExpr() });
				break;
			case FuToken.IS:
				let isExpr = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parsePrimaryExpr() });
				if (this.see(FuToken.ID)) {
					let def = this.#parseVar(isExpr.right, false);
					def.isAssigned = true;
					isExpr.right = def;
				}
				return isExpr;
			default:
				return left;
			}
		}
	}

	#parseEqualityExpr()
	{
		let left = this.#parseRelExpr();
		while (this.see(FuToken.EQUAL) || this.see(FuToken.NOT_EQUAL))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseRelExpr() });
		return left;
	}

	#parseAndExpr()
	{
		let left = this.#parseEqualityExpr();
		while (this.see(FuToken.AND))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseEqualityExpr() });
		return left;
	}

	#parseXorExpr()
	{
		let left = this.#parseAndExpr();
		while (this.see(FuToken.XOR))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseAndExpr() });
		return left;
	}

	#parseOrExpr()
	{
		let left = this.#parseXorExpr();
		while (this.see(FuToken.OR))
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseXorExpr() });
		return left;
	}

	#parseCondAndExpr()
	{
		let left = this.#parseOrExpr();
		while (this.see(FuToken.COND_AND)) {
			let saveXcrementParent = this.#xcrementParent;
			this.#xcrementParent = "&&";
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseOrExpr() });
			this.#xcrementParent = saveXcrementParent;
		}
		return left;
	}

	#parseCondOrExpr()
	{
		let left = this.#parseCondAndExpr();
		while (this.see(FuToken.COND_OR)) {
			let saveXcrementParent = this.#xcrementParent;
			this.#xcrementParent = "||";
			left = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseCondAndExpr() });
			this.#xcrementParent = saveXcrementParent;
		}
		return left;
	}

	#parseExpr()
	{
		let left = this.#parseCondOrExpr();
		if (this.see(FuToken.QUESTION_MARK)) {
			let result = Object.assign(new FuSelectExpr(), { loc: this.tokenLoc, cond: left });
			this.nextToken();
			let saveXcrementParent = this.#xcrementParent;
			this.#xcrementParent = "?";
			result.onTrue = this.#parseExpr();
			this.expect(FuToken.COLON);
			result.onFalse = this.#parseExpr();
			this.#xcrementParent = saveXcrementParent;
			return result;
		}
		return left;
	}

	#parseType()
	{
		return this.#parsePrimaryExpr(true);
	}

	#parseConstInitializer()
	{
		if (this.eat(FuToken.LEFT_BRACE)) {
			let result = Object.assign(new FuAggregateInitializer(), { loc: this.tokenLoc });
			this.#parseCollection(result.items, FuToken.RIGHT_BRACE);
			return result;
		}
		return this.#parseExpr();
	}

	#parseObjectLiteral()
	{
		let result = Object.assign(new FuAggregateInitializer(), { loc: this.tokenLoc });
		do {
			let loc = this.tokenLoc;
			let field = new FuSymbolReference();
			this.#parseName(field);
			this.expect(FuToken.ASSIGN);
			result.items.push(Object.assign(new FuBinaryExpr(), { loc: loc, left: field, op: FuToken.ASSIGN, right: this.#parseExpr() }));
		}
		while (this.eat(FuToken.COMMA));
		this.expect(FuToken.RIGHT_BRACE);
		return result;
	}

	#parseInitializer()
	{
		if (!this.eat(FuToken.ASSIGN))
			return null;
		if (this.eat(FuToken.LEFT_BRACE))
			return this.#parseObjectLiteral();
		return this.#parseExpr();
	}

	#addSymbol(scope, symbol)
	{
		if (scope.contains(symbol))
			this.host.reportStatementError(symbol, "Duplicate symbol");
		else
			scope.add(symbol);
	}

	#parseVar(type, initializer)
	{
		let result = Object.assign(new FuVar(), { typeExpr: type });
		this.#parseName(result);
		result.value = initializer ? this.#parseInitializer() : null;
		return result;
	}

	#parseConst(visibility)
	{
		this.expect(FuToken.CONST);
		let konst = Object.assign(new FuConst(), { visibility: visibility, typeExpr: this.#parseType(), visitStatus: FuVisitStatus.NOT_YET });
		this.#parseName(konst);
		this.expect(FuToken.ASSIGN);
		konst.value = this.#parseConstInitializer();
		this.#closeMember(FuToken.SEMICOLON, konst);
		return konst;
	}

	#parseAssign(allowVar, needSideEffect)
	{
		let left = allowVar ? this.#parseType() : this.#parseExpr();
		switch (this.currentToken) {
		case FuToken.ASSIGN:
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			return Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: left, op: this.nextToken(), right: this.#parseAssign(false, false) });
		case FuToken.ID:
			if (allowVar)
				return this.#parseVar(left, true);
			break;
		default:
			break;
		}
		if (needSideEffect && left != null && !left.hasSideEffect())
			this.reportError("Useless expression");
		return left;
	}

	#parseBlock(method)
	{
		let result = Object.assign(new FuBlock(), { loc: this.tokenLoc });
		this.expect(FuToken.LEFT_BRACE);
		while (!this.see(FuToken.RIGHT_BRACE) && !this.see(FuToken.END_OF_FILE))
			result.statements.push(this.#parseStatement());
		this.#closeMember(FuToken.RIGHT_BRACE, method);
		return result;
	}

	#parseAssert()
	{
		let result = Object.assign(new FuAssert(), { loc: this.tokenLoc });
		this.expect(FuToken.ASSERT);
		result.cond = this.#parseExpr();
		if (this.eat(FuToken.COMMA))
			result.message = this.#parseExpr();
		this.expect(FuToken.SEMICOLON);
		return result;
	}

	#parseBreak()
	{
		if (this.#currentLoopOrSwitch == null)
			this.reportError("'break' outside loop or 'switch'");
		let result = Object.assign(new FuBreak(), { loc: this.tokenLoc, loopOrSwitch: this.#currentLoopOrSwitch });
		this.expect(FuToken.BREAK);
		this.expect(FuToken.SEMICOLON);
		let loop;
		if ((loop = this.#currentLoopOrSwitch) instanceof FuLoop)
			loop.hasBreak = true;
		return result;
	}

	#parseContinue()
	{
		if (this.#currentLoop == null)
			this.reportError("'continue' outside loop");
		let result = Object.assign(new FuContinue(), { loc: this.tokenLoc, loop: this.#currentLoop });
		this.expect(FuToken.CONTINUE);
		this.expect(FuToken.SEMICOLON);
		return result;
	}

	#parseLoopBody(loop)
	{
		let outerLoop = this.#currentLoop;
		let outerLoopOrSwitch = this.#currentLoopOrSwitch;
		this.#currentLoop = loop;
		this.#currentLoopOrSwitch = loop;
		loop.body = this.#parseStatement();
		this.#currentLoopOrSwitch = outerLoopOrSwitch;
		this.#currentLoop = outerLoop;
	}

	#parseDoWhile()
	{
		let result = Object.assign(new FuDoWhile(), { loc: this.tokenLoc });
		this.expect(FuToken.DO);
		this.#parseLoopBody(result);
		this.expect(FuToken.WHILE);
		result.cond = this.#parseParenthesized();
		this.expect(FuToken.SEMICOLON);
		return result;
	}

	#parseFor()
	{
		let result = Object.assign(new FuFor(), { loc: this.tokenLoc });
		this.expect(FuToken.FOR);
		this.expect(FuToken.LEFT_PARENTHESIS);
		if (!this.see(FuToken.SEMICOLON))
			result.init = this.#parseAssign(true, true);
		this.expect(FuToken.SEMICOLON);
		if (!this.see(FuToken.SEMICOLON))
			result.cond = this.#parseExpr();
		this.expect(FuToken.SEMICOLON);
		if (!this.see(FuToken.RIGHT_PARENTHESIS))
			result.advance = this.#parseAssign(false, true);
		this.expect(FuToken.RIGHT_PARENTHESIS);
		this.#parseLoopBody(result);
		return result;
	}

	#parseForeachIterator(result)
	{
		this.#addSymbol(result, this.#parseVar(this.#parseType(), false));
	}

	#parseForeach()
	{
		let result = Object.assign(new FuForeach(), { loc: this.tokenLoc });
		this.expect(FuToken.FOREACH);
		this.expect(FuToken.LEFT_PARENTHESIS);
		if (this.eat(FuToken.LEFT_PARENTHESIS)) {
			this.#parseForeachIterator(result);
			this.expect(FuToken.COMMA);
			this.#parseForeachIterator(result);
			this.expect(FuToken.RIGHT_PARENTHESIS);
		}
		else
			this.#parseForeachIterator(result);
		this.expect(FuToken.IN);
		result.collection = this.#parseExpr();
		this.expect(FuToken.RIGHT_PARENTHESIS);
		this.#parseLoopBody(result);
		return result;
	}

	#parseIf()
	{
		let result = Object.assign(new FuIf(), { loc: this.tokenLoc });
		this.expect(FuToken.IF);
		result.cond = this.#parseParenthesized();
		result.onTrue = this.#parseStatement();
		if (this.eat(FuToken.ELSE))
			result.onFalse = this.#parseStatement();
		return result;
	}

	#parseLock()
	{
		let result = Object.assign(new FuLock(), { loc: this.tokenLoc });
		this.expect(FuToken.LOCK_);
		result.lock = this.#parseParenthesized();
		result.body = this.#parseStatement();
		return result;
	}

	#parseNative()
	{
		let result = Object.assign(new FuNative(), { loc: this.tokenLoc });
		this.expect(FuToken.NATIVE);
		if (this.see(FuToken.LITERAL_STRING))
			result.content = this.stringValue;
		else {
			let offset = this.charOffset;
			this.parsingNative = true;
			this.expect(FuToken.LEFT_BRACE);
			let nesting = 1;
			for (;;) {
				if (this.see(FuToken.END_OF_FILE)) {
					this.parsingNative = false;
					this.expect(FuToken.RIGHT_BRACE);
					return result;
				}
				if (this.see(FuToken.LEFT_BRACE))
					nesting++;
				else if (this.see(FuToken.RIGHT_BRACE)) {
					if (--nesting == 0)
						break;
				}
				this.nextToken();
			}
			this.parsingNative = false;
			console.assert(this.input[this.charOffset - 1] == 125);
			result.content = new TextDecoder().decode(this.input.subarray(offset, offset + this.charOffset - 1 - offset));
		}
		this.nextToken();
		return result;
	}

	#getCurrentLine()
	{
		return this.host.program.lineLocs.length - this.host.program.sourceFiles.at(-1).line - 1;
	}

	#getTokenColumn()
	{
		return this.tokenLoc - this.host.program.lineLocs.at(-1);
	}

	#setMemberEnd(member)
	{
		member.endLine = this.#getCurrentLine();
		member.endColumn = this.loc - this.host.program.lineLocs.at(-1);
	}

	#closeMember(expected, member)
	{
		if (member != null)
			this.#setMemberEnd(member);
		this.expect(expected);
	}

	#closeContainer(type)
	{
		type.endLine = this.#getCurrentLine();
		type.endColumn = this.loc - this.host.program.lineLocs.at(-1);
		this.expect(FuToken.RIGHT_BRACE);
	}

	#parseReturn(method)
	{
		let result = Object.assign(new FuReturn(), { loc: this.tokenLoc });
		this.nextToken();
		if (!this.see(FuToken.SEMICOLON))
			result.value = this.#parseExpr();
		this.#closeMember(FuToken.SEMICOLON, method);
		return result;
	}

	#parseSwitch()
	{
		let result = Object.assign(new FuSwitch(), { loc: this.tokenLoc });
		this.expect(FuToken.SWITCH);
		result.value = this.#parseParenthesized();
		this.expect(FuToken.LEFT_BRACE);
		let outerLoopOrSwitch = this.#currentLoopOrSwitch;
		this.#currentLoopOrSwitch = result;
		while (this.eat(FuToken.CASE)) {
			result.cases.push(new FuCase());
			let kase = result.cases.at(-1);
			do {
				let expr = this.#parseExpr();
				if (this.see(FuToken.ID))
					expr = this.#parseVar(expr, false);
				if (this.eat(FuToken.WHEN))
					expr = Object.assign(new FuBinaryExpr(), { loc: this.tokenLoc, left: expr, op: FuToken.WHEN, right: this.#parseExpr() });
				kase.values.push(expr);
				this.expect(FuToken.COLON);
			}
			while (this.eat(FuToken.CASE));
			if (this.see(FuToken.DEFAULT)) {
				this.reportError("Please remove 'case' before 'default'");
				break;
			}
			while (!this.see(FuToken.END_OF_FILE)) {
				kase.body.push(this.#parseStatement());
				switch (this.currentToken) {
				case FuToken.RIGHT_BRACE:
				case FuToken.CASE:
				case FuToken.DEFAULT:
					break;
				default:
					continue;
				}
				break;
			}
		}
		if (result.cases.length == 0)
			this.reportError("Switch with no cases");
		if (this.eat(FuToken.DEFAULT)) {
			this.expect(FuToken.COLON);
			do {
				if (this.see(FuToken.END_OF_FILE))
					break;
				result.defaultBody.push(this.#parseStatement());
			}
			while (!this.see(FuToken.RIGHT_BRACE));
		}
		this.expect(FuToken.RIGHT_BRACE);
		this.#currentLoopOrSwitch = outerLoopOrSwitch;
		return result;
	}

	#parseThrow()
	{
		let result = Object.assign(new FuThrow(), { loc: this.tokenLoc });
		this.expect(FuToken.THROW);
		result.class = new FuSymbolReference();
		this.#parseName(result.class);
		this.expectOrSkip(FuToken.LEFT_PARENTHESIS);
		result.message = this.see(FuToken.RIGHT_PARENTHESIS) ? null : this.#parseExpr();
		this.expect(FuToken.RIGHT_PARENTHESIS);
		this.expect(FuToken.SEMICOLON);
		return result;
	}

	#parseWhile()
	{
		let result = Object.assign(new FuWhile(), { loc: this.tokenLoc });
		this.expect(FuToken.WHILE);
		result.cond = this.#parseParenthesized();
		this.#parseLoopBody(result);
		return result;
	}

	#parseStatement()
	{
		switch (this.currentToken) {
		case FuToken.LEFT_BRACE:
			return this.#parseBlock(null);
		case FuToken.ASSERT:
			return this.#parseAssert();
		case FuToken.BREAK:
			return this.#parseBreak();
		case FuToken.CONST:
			return this.#parseConst(FuVisibility.PRIVATE);
		case FuToken.CONTINUE:
			return this.#parseContinue();
		case FuToken.DO:
			return this.#parseDoWhile();
		case FuToken.FOR:
			return this.#parseFor();
		case FuToken.FOREACH:
			return this.#parseForeach();
		case FuToken.IF:
			return this.#parseIf();
		case FuToken.LOCK_:
			return this.#parseLock();
		case FuToken.NATIVE:
			return this.#parseNative();
		case FuToken.RETURN:
			return this.#parseReturn(null);
		case FuToken.SWITCH:
			return this.#parseSwitch();
		case FuToken.THROW:
			return this.#parseThrow();
		case FuToken.WHILE:
			return this.#parseWhile();
		default:
			let expr = this.#parseAssign(true, true);
			this.expect(FuToken.SEMICOLON);
			return expr;
		}
	}

	#parseCallType()
	{
		switch (this.currentToken) {
		case FuToken.STATIC:
			this.nextToken();
			return FuCallType.STATIC;
		case FuToken.ABSTRACT:
			this.nextToken();
			return FuCallType.ABSTRACT;
		case FuToken.VIRTUAL:
			this.nextToken();
			return FuCallType.VIRTUAL;
		case FuToken.OVERRIDE:
			this.nextToken();
			return FuCallType.OVERRIDE;
		case FuToken.SEALED:
			this.nextToken();
			return FuCallType.SEALED;
		default:
			return FuCallType.NORMAL;
		}
	}

	#parseMethod(klass, method)
	{
		this.#addSymbol(klass, method);
		method.parameters.parent = klass;
		if (method.callType != FuCallType.STATIC)
			method.addThis(klass, this.eat(FuToken.EXCLAMATION_MARK));
		this.expectOrSkip(FuToken.LEFT_PARENTHESIS);
		if (!this.see(FuToken.RIGHT_PARENTHESIS)) {
			do {
				let doc = this.#parseDoc();
				let param = this.#parseVar(this.#parseType(), true);
				param.documentation = doc;
				this.#addSymbol(method.parameters, param);
			}
			while (this.eat(FuToken.COMMA));
		}
		this.expect(FuToken.RIGHT_PARENTHESIS);
		let throwsDoc = this.#parseDoc();
		if (this.eat(FuToken.THROWS)) {
			do {
				let decl = new FuThrowsDeclaration();
				if (throwsDoc == null)
					decl.documentation = this.#parseDoc();
				else if (method.throws.length > 0) {
					this.reportError("Exception documentation must follow the 'throws' keyword");
					decl.documentation = null;
				}
				else
					decl.documentation = throwsDoc;
				this.#parseName(decl);
				method.throws.push(decl);
			}
			while (this.eat(FuToken.COMMA));
		}
		if (method.callType == FuCallType.ABSTRACT)
			this.#closeMember(FuToken.SEMICOLON, method);
		else if (this.see(FuToken.FAT_ARROW))
			method.body = this.#parseReturn(method);
		else if (this.check(FuToken.LEFT_BRACE))
			method.body = this.#parseBlock(method);
	}

	#reportFormerError(line, column, length, message)
	{
		this.host.reportError(this.host.program.sourceFiles.at(-1).filename, line, column, column + length, message);
	}

	#reportCallTypeError(line, column, kind, callType)
	{
		let callTypeString = FuMethod.callTypeToString(callType);
		this.#reportFormerError(line, column, callTypeString.length, `${kind} cannot be ${callTypeString}`);
	}

	#parseClass(doc, line, column, isPublic, callType)
	{
		this.expect(FuToken.CLASS);
		let klass = Object.assign(new FuClass(), { documentation: doc, startLine: line, startColumn: column, isPublic: isPublic, callType: callType });
		if (this.#parseName(klass))
			this.#addSymbol(this.host.program, klass);
		if (this.eat(FuToken.COLON))
			this.#parseName(klass.baseClass);
		this.expect(FuToken.LEFT_BRACE);
		while (!this.see(FuToken.RIGHT_BRACE) && !this.see(FuToken.END_OF_FILE)) {
			doc = this.#parseDoc();
			line = this.#getCurrentLine();
			column = this.#getTokenColumn();
			let visibility;
			switch (this.currentToken) {
			case FuToken.INTERNAL:
				visibility = FuVisibility.INTERNAL;
				this.nextToken();
				break;
			case FuToken.PROTECTED:
				visibility = FuVisibility.PROTECTED;
				this.nextToken();
				break;
			case FuToken.PUBLIC:
				visibility = FuVisibility.PUBLIC;
				this.nextToken();
				break;
			case FuToken.NATIVE:
				klass.addNative(this.#parseNative());
				continue;
			default:
				visibility = FuVisibility.PRIVATE;
				break;
			}
			if (this.see(FuToken.CONST)) {
				let konst = this.#parseConst(visibility);
				konst.startLine = line;
				konst.startColumn = column;
				konst.documentation = doc;
				this.#addSymbol(klass, konst);
				continue;
			}
			let callTypeLine = this.#getCurrentLine();
			let callTypeColumn = this.#getTokenColumn();
			callType = this.#parseCallType();
			let foundName = this.#isFindName();
			let type = this.eat(FuToken.VOID) ? this.host.program.system.voidType : this.#parseType();
			let call;
			if (this.see(FuToken.LEFT_BRACE) && (call = type) instanceof FuCallExpr) {
				if (call.method.name != klass.name)
					this.reportError("Method with no return type");
				else {
					if (klass.callType == FuCallType.STATIC)
						this.reportError("Constructor in a static class");
					if (callType != FuCallType.NORMAL)
						this.#reportCallTypeError(callTypeLine, callTypeColumn, "Constructor", callType);
					if (call.arguments_.length != 0)
						this.reportError("Constructor parameters not supported");
					if (klass.constructor_ != null)
						this.reportError(`Duplicate constructor, already defined in line ${this.host.program.getLine(klass.constructor_.loc) + 1}`);
				}
				if (visibility == FuVisibility.PRIVATE)
					visibility = FuVisibility.INTERNAL;
				klass.constructor_ = Object.assign(new FuMethodBase(), { startLine: line, startColumn: column, loc: call.loc, documentation: doc, visibility: visibility, parent: klass, type: this.host.program.system.voidType, name: klass.name });
				klass.constructor_.parameters.parent = klass;
				klass.constructor_.addThis(klass, true);
				klass.constructor_.body = this.#parseBlock(klass.constructor_);
				if (foundName)
					this.#foundName = klass.constructor_;
				continue;
			}
			foundName = this.#isFindName();
			let loc = this.tokenLoc;
			let name = this.stringValue;
			if (!this.expect(FuToken.ID))
				continue;
			if (this.see(FuToken.LEFT_PARENTHESIS) || this.see(FuToken.EXCLAMATION_MARK)) {
				if (callType == FuCallType.STATIC || klass.callType == FuCallType.ABSTRACT) {
				}
				else if (klass.callType == FuCallType.STATIC)
					this.reportError("Only static methods allowed in a static class");
				else if (callType == FuCallType.ABSTRACT)
					this.#reportFormerError(callTypeLine, callTypeColumn, 8, "Abstract methods allowed only in an abstract class");
				else if (klass.callType == FuCallType.SEALED && callType == FuCallType.VIRTUAL)
					this.#reportFormerError(callTypeLine, callTypeColumn, 7, "Virtual methods disallowed in a sealed class");
				if (visibility == FuVisibility.PRIVATE && callType != FuCallType.STATIC && callType != FuCallType.NORMAL)
					this.#reportCallTypeError(callTypeLine, callTypeColumn, "Private method", callType);
				let method = Object.assign(new FuMethod(), { startLine: line, startColumn: column, loc: loc, documentation: doc, visibility: visibility, callType: callType, typeExpr: type, name: name });
				this.#parseMethod(klass, method);
				if (foundName)
					this.#foundName = method;
				continue;
			}
			if (callType != FuCallType.NORMAL)
				this.#reportCallTypeError(callTypeLine, callTypeColumn, "Field", callType);
			if (type == this.host.program.system.voidType)
				this.reportError("Field cannot be void");
			let field = Object.assign(new FuField(), { startLine: line, startColumn: column, loc: loc, documentation: doc, visibility: visibility, typeExpr: type, name: name, value: this.#parseInitializer() });
			this.#addSymbol(klass, field);
			this.#closeMember(FuToken.SEMICOLON, field);
			if (foundName)
				this.#foundName = field;
		}
		this.#closeContainer(klass);
	}

	#parseEnum(doc, line, column, isPublic)
	{
		this.expect(FuToken.ENUM);
		let flags = this.eat(FuToken.ASTERISK);
		let enu = this.host.program.system.newEnum(flags);
		enu.documentation = doc;
		enu.startLine = line;
		enu.startColumn = column;
		enu.isPublic = isPublic;
		if (this.#parseName(enu))
			this.#addSymbol(this.host.program, enu);
		this.expect(FuToken.LEFT_BRACE);
		do {
			let konst = Object.assign(new FuConst(), { visibility: FuVisibility.PUBLIC, documentation: this.#parseDoc(), type: enu, visitStatus: FuVisitStatus.NOT_YET });
			konst.startLine = this.#getCurrentLine();
			konst.startColumn = this.#getTokenColumn();
			this.#parseName(konst);
			if (this.eat(FuToken.ASSIGN))
				konst.value = this.#parseExpr();
			else if (flags)
				this.reportError("enum* symbol must be assigned a value");
			this.#addSymbol(enu, konst);
			this.#setMemberEnd(konst);
		}
		while (this.eat(FuToken.COMMA));
		this.#closeContainer(enu);
	}

	parse(filename, input, inputLength)
	{
		this.open(filename, input, inputLength);
		while (!this.see(FuToken.END_OF_FILE)) {
			let doc = this.#parseDoc();
			let line = this.#getCurrentLine();
			let column = this.#getTokenColumn();
			let isPublic = this.eat(FuToken.PUBLIC);
			switch (this.currentToken) {
			case FuToken.CLASS:
				this.#parseClass(doc, line, column, isPublic, FuCallType.NORMAL);
				break;
			case FuToken.ABSTRACT:
			case FuToken.SEALED:
			case FuToken.STATIC:
				this.#parseClass(doc, line, column, isPublic, this.#parseCallType());
				break;
			case FuToken.ENUM:
				this.#parseEnum(doc, line, column, isPublic);
				break;
			case FuToken.NATIVE:
				this.host.program.topLevelNatives.push(this.#parseNative().content);
				break;
			default:
				this.reportError("Expected class or enum");
				this.nextToken();
				break;
			}
		}
	}
}

export class FuSemaHost extends FuParserHost
{

	getResourceLength(name, expr)
	{
		return 0;
	}
}

export class GenHost extends FuSemaHost
{
}

export class FuConsoleHost extends GenHost
{

	static VERSION = "3.3.10";

	static usage(app)
	{
		console.log(`Usage: ${app} [OPTIONS] -o FILE INPUT.fu`);
		console.log("Options:");
		console.log("-o FILE    Write to the specified file, extension determines language");
		console.log("-n NAME    Specify C++/C# namespace, Java package or C name prefix");
		console.log("-D NAME    Define conditional compilation symbol");
		console.log("-r FILE.fu Read the specified source file but don't emit code for it");
		console.log("-I DIR     Add directory to resource search path");
		console.log("-l LANG    Set target language explicitly:");
		console.log("           c, cpp, cs, d, java, js, py, swift, ts, d.ts, cl");
		console.log("--help     Display this information");
		console.log("--version  Display version information");
	}
	#errors = false;

	hasErrors()
	{
		return this.#errors;
	}

	setErrors(value)
	{
		this.#errors = value;
	}

	reportError(filename, line, startUtf16Column, endUtf16Column, message)
	{
		this.#errors = true;
		console.error(`${filename}(${line + 1}): ERROR: ${message}`);
	}

	emit(program, lang, namespace_, outputFile)
	{
		let gen;
		switch (lang) {
		case "c":
			gen = new GenC();
			break;
		case "cpp":
			gen = new GenCpp();
			break;
		case "cs":
			gen = new GenCs();
			break;
		case "d":
			gen = new GenD();
			break;
		case "java":
			gen = new GenJava();
			outputFile = this.toDirectory(outputFile);
			break;
		case "js":
		case "mjs":
			gen = new GenJs();
			break;
		case "py":
			gen = new GenPy();
			break;
		case "swift":
			gen = new GenSwift();
			break;
		case "ts":
			let genTs = new GenTs();
			genTs.withGenFullCode();
			gen = genTs;
			break;
		case "d.ts":
			gen = new GenTs();
			break;
		case "cl":
			gen = new GenCl();
			break;
		default:
			console.error(`fut: ERROR: Unknown language: ${lang}`);
			this.setErrors(true);
			return;
		}
		gen.setHost(this);
		gen.writeProgram(program, outputFile, namespace_);
	}
}

export class FuSema
{
	#host;
	#currentMethod = null;
	#currentScope;
	#currentPureMethods = new Set();
	#currentPureArguments = {};
	#poison = Object.assign(new FuType(), { name: "poison" });

	setHost(host)
	{
		this.#host = host;
	}

	#reportError(statement, message)
	{
		this.#host.reportStatementError(statement, message);
	}

	#poisonError(statement, message)
	{
		this.#reportError(statement, message);
		return this.#poison;
	}

	#resolveBase(klass)
	{
		if (klass.hasBaseClass()) {
			this.#currentScope = klass;
			let baseClass;
			if ((baseClass = this.#host.program.tryLookup(klass.baseClass.name, true)) instanceof FuClass) {
				if (klass.isPublic && !baseClass.isPublic)
					this.#reportError(klass.baseClass, "Public class cannot derive from an internal class");
				klass.baseClass.symbol = baseClass;
				baseClass.hasSubclasses = true;
				klass.parent = baseClass;
			}
			else
				this.#reportError(klass.baseClass, `Base class '${klass.baseClass.name}' not found`);
		}
		this.#host.program.classes.push(klass);
	}

	#checkBaseCycle(klass)
	{
		let hare = klass;
		let tortoise = klass;
		do {
			hare = hare.parent;
			if (hare == null)
				return;
			if (hare.id == FuId.EXCEPTION_CLASS)
				klass.id = FuId.EXCEPTION_CLASS;
			hare = hare.parent;
			if (hare == null)
				return;
			if (hare.id == FuId.EXCEPTION_CLASS)
				klass.id = FuId.EXCEPTION_CLASS;
			tortoise = tortoise.parent;
		}
		while (tortoise != hare);
		this.#currentScope = klass;
		this.#reportError(klass, `Circular inheritance for class '${klass.name}'`);
	}

	static #takePtr(expr)
	{
		let arrayStg;
		if ((arrayStg = expr.type) instanceof FuArrayStorageType)
			arrayStg.ptrTaken = true;
	}

	#coerce(expr, type)
	{
		if (expr == this.#poison || type == this.#poison)
			return false;
		if (!type.isAssignableFrom(expr.type)) {
			this.#reportError(expr, `Cannot convert '${expr.type}' to '${type}'`);
			return false;
		}
		let prefix;
		if ((prefix = expr) instanceof FuPrefixExpr && prefix.op == FuToken.NEW && !(type instanceof FuDynamicPtrType)) {
			let newType = expr.type;
			let kind = newType.class.id == FuId.ARRAY_PTR_CLASS ? "array" : "object";
			this.#reportError(expr, `Dynamically allocated ${kind} must be assigned to a '${expr.type}' reference`);
			return false;
		}
		FuSema.#takePtr(expr);
		return true;
	}

	#coercePermanent(expr, type)
	{
		if (!this.#coerce(expr, type))
			return false;
		if (type.id == FuId.STRING_PTR_TYPE && expr.isNewString(true)) {
			this.#reportError(expr, "New string must be assigned to 'string()'");
			return false;
		}
		let call;
		if ((call = expr) instanceof FuCallExpr && call.method.symbol.id != FuId.LIST_LAST && expr.type instanceof FuStorageType && !(type instanceof FuStorageType)) {
			this.#reportError(expr, `Returned object must be assigned to '${expr.type}'`);
			return false;
		}
		return true;
	}

	#visitInterpolatedString(expr)
	{
		let partsCount = 0;
		let s = "";
		for (let partsIndex = 0; partsIndex < expr.parts.length; partsIndex++) {
			let part = expr.parts[partsIndex];
			s += part.prefix;
			let arg = this.#visitExpr(part.argument);
			if (this.#coerce(arg, this.#host.program.system.printableType)) {
				if (arg.type instanceof FuIntegerType) {
					switch (part.format) {
					case 32:
						let literalLong;
						if ((literalLong = arg) instanceof FuLiteralLong && part.widthExpr == null) {
							s += `${literalLong.value}`;
							continue;
						}
						break;
					case 68:
					case 100:
					case 88:
					case 120:
						if (part.widthExpr != null && part.precision >= 0)
							this.#reportError(part.widthExpr, "Cannot format an integer with both width and precision");
						break;
					case 85:
					case 117:
						break;
					default:
						this.#reportError(arg, "Invalid format");
						break;
					}
				}
				else if (arg.type instanceof FuFloatingType) {
					switch (part.format) {
					case 32:
					case 70:
					case 102:
					case 69:
					case 101:
						break;
					default:
						this.#reportError(arg, "Invalid format");
						break;
					}
				}
				else {
					if (part.format != 32)
						this.#reportError(arg, "Invalid format");
					else {
						let literalString;
						if ((literalString = arg) instanceof FuLiteralString && part.widthExpr == null) {
							s += literalString.value;
							continue;
						}
					}
				}
			}
			let targetPart = expr.parts[partsCount++];
			targetPart.prefix = s;
			targetPart.argument = arg;
			targetPart.widthExpr = part.widthExpr;
			targetPart.width = part.widthExpr != null ? this.#foldConstInt(part.widthExpr) : 0;
			targetPart.format = part.format;
			targetPart.precision = part.precision;
			s = "";
		}
		s += expr.suffix;
		if (partsCount == 0)
			return this.#host.program.system.newLiteralString(s, expr.loc);
		expr.type = this.#host.program.system.stringStorageType;
		expr.parts.splice(partsCount, expr.parts.length - partsCount);
		expr.suffix = s;
		return expr;
	}

	#lookup(expr, scope)
	{
		if (expr.symbol == null) {
			expr.symbol = scope.tryLookup(expr.name, expr.left == null);
			if (expr.symbol == null)
				return this.#poisonError(expr, `'${expr.name}' not found`);
			expr.type = expr.symbol.type;
		}
		let konst;
		if (!(scope instanceof FuEnum) && (konst = expr.symbol) instanceof FuConst) {
			this.#resolveConst(konst);
			if (konst.value.isConst(false)) {
				let intValue;
				if (konst.type instanceof FuFloatingType && (intValue = konst.value) instanceof FuLiteralLong)
					return this.#toLiteralDouble(expr, Number(intValue.value));
				return konst.value;
			}
		}
		return expr;
	}

	#addCppFriendMain()
	{
		if (this.#currentMethod != null && this.#currentMethod.id == FuId.MAIN) {
			let klass = this.#currentMethod.parent;
			klass.cppFriends.add(this.#currentMethod.parameters.count() == 1 ? "int main(int argc, char **argv)" : "int main()");
		}
	}

	#getCurrentContainer()
	{
		for (let scope = this.#currentScope; scope != null; scope = scope.parent) {
			let container;
			if ((container = scope) instanceof FuContainerType)
				return container;
		}
		throw new Error();
	}

	#addCppFriend(member)
	{
		let currentContainer = this.#getCurrentContainer();
		if (member.parent != currentContainer) {
			let targetClass = member.parent;
			targetClass.cppFriends.add(currentContainer.name);
		}
		else
			this.#addCppFriendMain();
	}

	#visitSymbolReference(expr)
	{
		if (expr.left == null) {
			let resolved = this.#lookup(expr, this.#currentScope);
			let nearMember;
			if ((nearMember = expr.symbol) instanceof FuMember) {
				let memberClass;
				if (nearMember.visibility == FuVisibility.PRIVATE && (memberClass = nearMember.parent) instanceof FuClass) {
					if (memberClass != this.#getCurrentContainer())
						this.#reportError(expr, `Cannot access private member '${expr.name}'`);
					else
						this.#addCppFriendMain();
				}
				else if (nearMember.visibility == FuVisibility.INTERNAL)
					this.#addCppFriend(nearMember);
				if (!nearMember.isStatic() && (this.#currentMethod == null || this.#currentMethod.isStatic()))
					this.#reportError(expr, `Cannot use instance member '${expr.name}' from static context`);
			}
			let symbol;
			let v;
			if ((symbol = resolved) instanceof FuSymbolReference && (v = symbol.symbol) instanceof FuVar) {
				let loop;
				if ((loop = v.parent) instanceof FuFor)
					loop.isIndVarUsed = true;
				else if (this.#currentPureArguments.hasOwnProperty(v))
					return this.#currentPureArguments[v];
			}
			return resolved;
		}
		let left = this.#visitExpr(expr.left, true);
		if (left == this.#poison)
			return left;
		let scope;
		let baseSymbol;
		let isBase = (baseSymbol = left) instanceof FuSymbolReference && baseSymbol.symbol.id == FuId.BASE_PTR;
		if (isBase) {
			if (this.#currentMethod == null)
				return this.#poisonError(left, "'base' invalid outside methods");
			if (this.#currentMethod.isStatic())
				return this.#poisonError(left, "'base' invalid in static context");
			let baseClass;
			if (!((baseClass = this.#currentMethod.parent.parent) instanceof FuClass))
				return this.#poisonError(left, "No base class");
			scope = baseClass;
		}
		else {
			let leftSymbol;
			let obj;
			if ((leftSymbol = left) instanceof FuSymbolReference && (obj = leftSymbol.symbol) instanceof FuScope)
				scope = obj;
			else {
				scope = left.type;
				let klass;
				if ((klass = scope) instanceof FuClassType)
					scope = klass.class;
			}
		}
		let result = this.#lookup(expr, scope);
		let member;
		if ((member = expr.symbol) instanceof FuMember) {
			switch (member.visibility) {
			case FuVisibility.PRIVATE:
				if (member.parent != this.#currentMethod.parent || this.#currentMethod.parent != scope)
					this.#reportError(expr, `Cannot access private member '${expr.name}'`);
				else
					this.#addCppFriendMain();
				break;
			case FuVisibility.INTERNAL:
				this.#addCppFriend(member);
				break;
			case FuVisibility.PROTECTED:
				if (isBase)
					break;
				let currentClass = this.#currentMethod.parent;
				let scopeClass = scope;
				if (!currentClass.isSameOrBaseOf(scopeClass))
					this.#reportError(expr, `Cannot access protected member '${expr.name}'`);
				break;
			case FuVisibility.NUMERIC_ELEMENT_TYPE:
				let klass;
				if ((klass = left.type) instanceof FuClassType && !(klass.getElementType() instanceof FuNumericType))
					this.#reportError(expr, "Method restricted to collections of numbers");
				break;
			case FuVisibility.FINAL_VALUE_TYPE:
				if (!left.type.asClassType().getValueType().isFinal())
					this.#reportError(expr, "Method restricted to dictionaries with storage values");
				break;
			default:
				switch (expr.symbol.id) {
				case FuId.ARRAY_LENGTH:
					let arrayStorage;
					if (left.type.id != FuId.MAIN_ARGS_TYPE && (arrayStorage = left.type) instanceof FuArrayStorageType)
						return this.#toLiteralLong(expr, BigInt(arrayStorage.length));
					break;
				case FuId.STRING_LENGTH:
					let leftLiteral;
					if ((leftLiteral = left) instanceof FuLiteralString) {
						let length = leftLiteral.getAsciiLength();
						if (length >= 0)
							return this.#toLiteralLong(expr, BigInt(length));
					}
					break;
				default:
					break;
				}
				break;
			}
			if (!(member instanceof FuMethodGroup)) {
				let leftType;
				if ((leftType = left) instanceof FuSymbolReference && leftType.symbol instanceof FuType) {
					if (!member.isStatic())
						this.#reportError(expr, `Cannot use instance member '${expr.name}' without an object`);
				}
				else if (member.isStatic())
					this.#reportError(expr, `'${expr.name}' is static`);
			}
		}
		if (result != expr)
			return result;
		return Object.assign(new FuSymbolReference(), { loc: expr.loc, left: left, name: expr.name, symbol: expr.symbol, type: expr.type });
	}

	static #union(left, right)
	{
		if (right == null)
			return left;
		if (right.min < left.min) {
			if (right.max >= left.max)
				return right;
			return FuRangeType.new(right.min, left.max);
		}
		if (right.max > left.max)
			return FuRangeType.new(left.min, right.max);
		return left;
	}

	#getIntegerType(left, right)
	{
		let type = this.#host.program.system.promoteIntegerTypes(left.type, right.type);
		this.#coerce(left, type);
		this.#coerce(right, type);
		return type;
	}

	#getShiftType(left, right)
	{
		let intType = this.#host.program.system.intType;
		this.#coerce(left, intType);
		this.#coerce(right, intType);
		return left.type instanceof FuRangeType ? intType : left.type;
	}

	#getNumericType(left, right)
	{
		let type = this.#host.program.system.promoteNumericTypes(left.type, right.type);
		this.#coerce(left, type);
		this.#coerce(right, type);
		return type;
	}

	static #saturatedNeg(a)
	{
		if (a == -2147483648)
			return 2147483647;
		return -a;
	}

	static #saturatedAdd(a, b)
	{
		let c = BigInt(a);
		return Number(((x, min, max) => x < min ? min : x > max ? max : x)(c + BigInt(b), -2147483648, 2147483647));
	}

	static #saturatedSub(a, b)
	{
		if (b == -2147483648)
			return a < 0 ? a ^ b : 2147483647;
		return FuSema.#saturatedAdd(a, -b);
	}

	static #saturatedMul(a, b)
	{
		if (a == 0 || b == 0)
			return 0;
		if (a == -2147483648)
			return b >> 31 ^ a;
		if (b == -2147483648)
			return a >> 31 ^ b;
		if ((2147483647 / Math.abs(a) | 0) < Math.abs(b))
			return (a ^ b) >> 31 ^ 2147483647;
		return a * b;
	}

	static #saturatedDiv(a, b)
	{
		if (a == -2147483648 && b == -1)
			return 2147483647;
		return a / b | 0;
	}

	static #saturatedShiftRight(a, b)
	{
		return a >> (b >= 31 || b < 0 ? 31 : b);
	}

	static #bitwiseUnsignedOp(left, op, right)
	{
		let leftVariableBits = left.getVariableBits();
		let rightVariableBits = right.getVariableBits();
		let min;
		let max;
		switch (op) {
		case FuToken.AND:
			min = left.min & right.min & ~FuRangeType.getMask(~left.min & ~right.min & (leftVariableBits | rightVariableBits));
			max = (left.max | leftVariableBits) & (right.max | rightVariableBits);
			if (max > left.max)
				max = left.max;
			if (max > right.max)
				max = right.max;
			break;
		case FuToken.OR:
			min = (left.min & ~leftVariableBits) | (right.min & ~rightVariableBits);
			max = left.max | right.max | FuRangeType.getMask(left.max & right.max & FuRangeType.getMask(leftVariableBits | rightVariableBits));
			if (min < left.min)
				min = left.min;
			if (min < right.min)
				min = right.min;
			break;
		case FuToken.XOR:
			let variableBits = leftVariableBits | rightVariableBits;
			min = (left.min ^ right.min) & ~variableBits;
			max = (left.max ^ right.max) | variableBits;
			break;
		default:
			throw new Error();
		}
		if (min > max)
			return FuRangeType.new(max, min);
		return FuRangeType.new(min, max);
	}

	#isEnumOp(left, right)
	{
		if (left.type instanceof FuEnum) {
			if (left.type.id != FuId.BOOL_TYPE && !(left.type instanceof FuEnumFlags))
				this.#reportError(left, `Define flags enumeration as 'enum* ${left.type}'`);
			this.#coerce(right, left.type);
			return true;
		}
		return false;
	}

	#bitwiseOp(left, op, right)
	{
		let leftRange;
		let rightRange;
		if ((leftRange = left.type) instanceof FuRangeType && (rightRange = right.type) instanceof FuRangeType) {
			let range = null;
			let rightNegative;
			let rightPositive;
			if (rightRange.min >= 0) {
				rightNegative = null;
				rightPositive = rightRange;
			}
			else if (rightRange.max < 0) {
				rightNegative = rightRange;
				rightPositive = null;
			}
			else {
				rightNegative = FuRangeType.new(rightRange.min, -1);
				rightPositive = FuRangeType.new(0, rightRange.max);
			}
			if (leftRange.min < 0) {
				let leftNegative = leftRange.max < 0 ? leftRange : FuRangeType.new(leftRange.min, -1);
				if (rightNegative != null)
					range = FuSema.#bitwiseUnsignedOp(leftNegative, op, rightNegative);
				if (rightPositive != null)
					range = FuSema.#union(FuSema.#bitwiseUnsignedOp(leftNegative, op, rightPositive), range);
			}
			if (leftRange.max >= 0) {
				let leftPositive = leftRange.min >= 0 ? leftRange : FuRangeType.new(0, leftRange.max);
				if (rightNegative != null)
					range = FuSema.#union(FuSema.#bitwiseUnsignedOp(leftPositive, op, rightNegative), range);
				if (rightPositive != null)
					range = FuSema.#union(FuSema.#bitwiseUnsignedOp(leftPositive, op, rightPositive), range);
			}
			return range;
		}
		if (this.#isEnumOp(left, right))
			return left.type;
		return this.#getIntegerType(left, right);
	}

	static #newRangeType(a, b, c, d)
	{
		if (a > b) {
			let t = a;
			a = b;
			b = t;
		}
		if (c > d) {
			let t = c;
			c = d;
			d = t;
		}
		return FuRangeType.new(a <= c ? a : c, b >= d ? b : d);
	}

	#toLiteralBool(expr, value)
	{
		let result = value ? new FuLiteralTrue() : new FuLiteralFalse();
		result.loc = expr.loc;
		result.type = this.#host.program.system.boolType;
		return result;
	}

	#toLiteralLong(expr, value)
	{
		return this.#host.program.system.newLiteralLong(value, expr.loc);
	}

	#toLiteralDouble(expr, value)
	{
		return Object.assign(new FuLiteralDouble(), { loc: expr.loc, type: this.#host.program.system.doubleType, value: value });
	}

	#checkLValue(expr)
	{
		for (;;) {
			let indexing;
			if (expr instanceof FuSymbolReference) {
				const symbol = expr;
				if (symbol.symbol instanceof FuVar) {
					const def = symbol.symbol;
					def.isAssigned = true;
					{
						const fuSwitchValue = symbol.symbol.parent;
						if (fuSwitchValue instanceof FuFor) {
							const forLoop = symbol.symbol.parent;
							forLoop.isRange = false;
						}
						else if (fuSwitchValue instanceof FuForeach)
							this.#reportError(expr, "Cannot assign a foreach iteration variable");
					}
					for (let scope = this.#currentScope; !(scope instanceof FuClass); scope = scope.parent) {
						let forLoop;
						let binaryCond;
						if ((forLoop = scope) instanceof FuFor && forLoop.isRange && (binaryCond = forLoop.cond) instanceof FuBinaryExpr && binaryCond.right.isReferenceTo(symbol.symbol))
							forLoop.isRange = false;
					}
					return;
				}
				else if (symbol.symbol instanceof FuField) {
					if (symbol.left == null) {
						if (!this.#currentMethod.isMutator())
							this.#reportError(expr, "Cannot modify field in a non-mutating method");
						return;
					}
					{
						const fuSwitchValue = symbol.left.type;
						if (fuSwitchValue instanceof FuStorageType)
							expr = symbol.left;
						else if (fuSwitchValue instanceof FuReadWriteClassType)
							return;
						else if (fuSwitchValue instanceof FuClassType) {
							this.#reportError(expr, "Cannot modify field through a read-only reference");
							return;
						}
						else
							throw new Error();
					}
				}
				else if (symbol.symbol instanceof FuStaticProperty)
					return;
				else {
					this.#reportError(expr, "Cannot modify this");
					return;
				}
			}
			else if ((indexing = expr) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET) {
				{
					const fuSwitchValue = indexing.left.type;
					if (fuSwitchValue instanceof FuStorageType)
						expr = indexing.left;
					else if (fuSwitchValue instanceof FuReadWriteClassType)
						return;
					else if (fuSwitchValue instanceof FuClassType) {
						this.#reportError(expr, "Cannot modify collection through a read-only reference");
						return;
					}
					else
						throw new Error();
				}
			}
			else if (expr instanceof FuCallExpr) {
				const call = expr;
				if (call.type instanceof FuReadWriteClassType)
					return;
				else if (call.type instanceof FuClassType) {
					this.#reportError(expr, "Cannot modify this");
					return;
				}
				else
					throw new Error();
			}
			else {
				this.#reportError(expr, "Cannot modify this");
				return;
			}
		}
	}

	#concatenate(left, right)
	{
		let result = Object.assign(new FuInterpolatedString(), { loc: left.loc, type: this.#host.program.system.stringStorageType });
		result.parts.push(...left.parts);
		if (right.parts.length == 0)
			result.suffix = left.suffix + right.suffix;
		else {
			result.parts.push(...right.parts);
			let middle = result.parts[left.parts.length];
			middle.prefix = left.suffix + middle.prefix;
			result.suffix = right.suffix;
		}
		return result;
	}

	#toInterpolatedString(expr)
	{
		let interpolated;
		if ((interpolated = expr) instanceof FuInterpolatedString)
			return interpolated;
		let result = Object.assign(new FuInterpolatedString(), { loc: expr.loc, type: this.#host.program.system.stringStorageType });
		let literal;
		if ((literal = expr) instanceof FuLiteralString)
			result.suffix = literal.value;
		else {
			result.addPart("", expr);
			result.suffix = "";
		}
		return result;
	}

	#checkComparison(left, right)
	{
		if (left.type instanceof FuEnum)
			this.#coerce(right, left.type);
		else {
			let doubleType = this.#host.program.system.doubleType;
			this.#coerce(left, doubleType);
			this.#coerce(right, doubleType);
		}
	}

	#openScope(scope)
	{
		scope.parent = this.#currentScope;
		this.#currentScope = scope;
	}

	#closeScope()
	{
		this.#currentScope = this.#currentScope.parent;
	}

	#checkInstantiable(klass, location)
	{
		switch (klass.callType) {
		case FuCallType.STATIC:
			this.#reportError(location, "Cannot instantiate static class");
			break;
		case FuCallType.ABSTRACT:
			this.#reportError(location, "Cannot instantiate abstract class");
			break;
		default:
			break;
		}
	}

	#resolveNew(expr)
	{
		if (expr.type != null)
			return expr;
		let type;
		let binaryNew;
		if ((binaryNew = expr.inner) instanceof FuBinaryExpr && binaryNew.op == FuToken.LEFT_BRACE) {
			type = this.#toType(binaryNew.left, true);
			let klass;
			if (!((klass = type) instanceof FuClassType) || klass instanceof FuReadWriteClassType)
				return this.#poisonError(expr, "Invalid argument to new");
			this.#checkInstantiable(klass.class, expr);
			let init = binaryNew.right;
			this.#resolveObjectLiteral(klass, init);
			expr.type = Object.assign(new FuDynamicPtrType(), { loc: expr.loc, class: klass.class });
			expr.inner = init;
			return expr;
		}
		type = this.#toType(expr.inner, true);
		if (type instanceof FuArrayStorageType) {
			const array = type;
			expr.type = Object.assign(new FuDynamicPtrType(), { loc: expr.loc, class: this.#host.program.system.arrayPtrClass, typeArg0: array.getElementType() });
			expr.inner = array.lengthExpr;
			return expr;
		}
		else if (type instanceof FuStorageType) {
			const klass = type;
			expr.type = Object.assign(new FuDynamicPtrType(), { loc: expr.loc, class: klass.class, typeArg0: klass.typeArg0, typeArg1: klass.typeArg1 });
			expr.inner = null;
			return expr;
		}
		else
			return this.#poisonError(expr, "Invalid argument to new");
	}

	#visitPrefixExpr(expr)
	{
		let inner;
		let type;
		switch (expr.op) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			inner = this.#visitExpr(expr.inner);
			if (inner == this.#poison)
				return inner;
			this.#checkLValue(inner);
			this.#coerce(inner, this.#host.program.system.doubleType);
			let xcrementRange;
			if ((xcrementRange = inner.type) instanceof FuRangeType) {
				let delta = expr.op == FuToken.INCREMENT ? 1 : -1;
				type = FuRangeType.new(xcrementRange.min + delta, xcrementRange.max + delta);
			}
			else
				type = inner.type;
			expr.inner = inner;
			expr.type = type;
			return expr;
		case FuToken.MINUS:
			inner = this.#visitExpr(expr.inner);
			if (inner == this.#poison)
				return inner;
			this.#coerce(inner, this.#host.program.system.doubleType);
			let negRange;
			if ((negRange = inner.type) instanceof FuRangeType) {
				if (negRange.min == negRange.max)
					return this.#toLiteralLong(expr, BigInt(-negRange.min));
				type = FuRangeType.new(FuSema.#saturatedNeg(negRange.max), FuSema.#saturatedNeg(negRange.min));
			}
			else {
				let d;
				if ((d = inner) instanceof FuLiteralDouble)
					return this.#toLiteralDouble(expr, -d.value);
				else {
					let l;
					if ((l = inner) instanceof FuLiteralLong)
						return this.#toLiteralLong(expr, -l.value);
					else
						type = inner.type;
				}
			}
			break;
		case FuToken.TILDE:
			inner = this.#visitExpr(expr.inner);
			if (inner == this.#poison)
				return inner;
			if (inner.type instanceof FuEnumFlags)
				type = inner.type;
			else {
				this.#coerce(inner, this.#host.program.system.intType);
				let notRange;
				if ((notRange = inner.type) instanceof FuRangeType)
					type = FuRangeType.new(~notRange.max, ~notRange.min);
				else
					type = inner.type;
			}
			break;
		case FuToken.EXCLAMATION_MARK:
			inner = this.#resolveBool(expr.inner);
			type = this.#host.program.system.boolType;
			break;
		case FuToken.NEW:
			return this.#resolveNew(expr);
		case FuToken.RESOURCE:
			let resourceName;
			if (!((resourceName = this.#foldConst(expr.inner)) instanceof FuLiteralString))
				return this.#poisonError(expr.inner, "Resource name must be a string");
			inner = resourceName;
			type = Object.assign(new FuArrayStorageType(), { class: this.#host.program.system.arrayStorageClass, typeArg0: this.#host.program.system.byteType, length: this.#host.getResourceLength(resourceName.value, expr) });
			break;
		default:
			throw new Error();
		}
		return Object.assign(new FuPrefixExpr(), { loc: expr.loc, op: expr.op, inner: inner, type: type });
	}

	#visitPostfixExpr(expr)
	{
		expr.inner = this.#visitExpr(expr.inner);
		switch (expr.op) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			this.#checkLValue(expr.inner);
			this.#coerce(expr.inner, this.#host.program.system.doubleType);
			expr.type = expr.inner.type;
			return expr;
		default:
			return this.#poisonError(expr, `Unexpected ${FuLexer.tokenToString(expr.op)}`);
		}
	}

	static #canCompareEqual(left, right)
	{
		if (left instanceof FuNumericType)
			return right instanceof FuNumericType;
		else if (left instanceof FuEnum)
			return left == right;
		else if (left instanceof FuClassType) {
			const leftClass = left;
			if (left.nullable && right.id == FuId.NULL_TYPE)
				return true;
			if ((left instanceof FuStorageType && right instanceof FuOwningType) || (left instanceof FuDynamicPtrType && right instanceof FuStorageType))
				return false;
			let rightClass;
			return (rightClass = right) instanceof FuClassType && (leftClass.class.isSameOrBaseOf(rightClass.class) || rightClass.class.isSameOrBaseOf(leftClass.class)) && leftClass.equalTypeArguments(rightClass);
		}
		else
			return left.id == FuId.NULL_TYPE && right.nullable;
	}

	#resolveEquality(expr, left, right)
	{
		if (!FuSema.#canCompareEqual(left.type, right.type))
			return this.#poisonError(expr, `Cannot compare '${left.type}' with '${right.type}'`);
		let leftRange;
		let rightRange;
		if ((leftRange = left.type) instanceof FuRangeType && (rightRange = right.type) instanceof FuRangeType) {
			if (leftRange.min == leftRange.max && leftRange.min == rightRange.min && leftRange.min == rightRange.max)
				return this.#toLiteralBool(expr, expr.op == FuToken.EQUAL);
			if (leftRange.max < rightRange.min || leftRange.min > rightRange.max)
				return this.#toLiteralBool(expr, expr.op == FuToken.NOT_EQUAL);
		}
		else {
			let leftLong;
			let rightLong;
			let leftDouble;
			let rightDouble;
			let leftString;
			let rightString;
			if ((leftLong = left) instanceof FuLiteralLong && (rightLong = right) instanceof FuLiteralLong)
				return this.#toLiteralBool(expr, (expr.op == FuToken.NOT_EQUAL) != (leftLong.value == rightLong.value));
			else if ((leftDouble = left) instanceof FuLiteralDouble && (rightDouble = right) instanceof FuLiteralDouble)
				return this.#toLiteralBool(expr, (expr.op == FuToken.NOT_EQUAL) != (leftDouble.value == rightDouble.value));
			else if ((leftString = left) instanceof FuLiteralString && (rightString = right) instanceof FuLiteralString)
				return this.#toLiteralBool(expr, (expr.op == FuToken.NOT_EQUAL) != (leftString.value == rightString.value));
			else if ((left instanceof FuLiteralNull && right instanceof FuLiteralNull) || (left instanceof FuLiteralFalse && right instanceof FuLiteralFalse) || (left instanceof FuLiteralTrue && right instanceof FuLiteralTrue))
				return this.#toLiteralBool(expr, expr.op == FuToken.EQUAL);
			else if ((left instanceof FuLiteralFalse && right instanceof FuLiteralTrue) || (left instanceof FuLiteralTrue && right instanceof FuLiteralFalse))
				return this.#toLiteralBool(expr, expr.op == FuToken.NOT_EQUAL);
			if (left.type instanceof FuEnum && left.isConst(false) && right.isConst(false))
				return this.#toLiteralBool(expr, (expr.op == FuToken.NOT_EQUAL) != (left.intValue() == right.intValue()));
		}
		FuSema.#takePtr(left);
		FuSema.#takePtr(right);
		return Object.assign(new FuBinaryExpr(), { loc: expr.loc, left: left, op: expr.op, right: right, type: this.#host.program.system.boolType });
	}

	#setSharedAssign(left, right)
	{
		if (left.type instanceof FuDynamicPtrType && !right.isUnique()) {
			left.setShared();
			right.setShared();
		}
	}

	#checkIsHierarchy(leftPtr, left, rightClass, expr, op, alwaysMessage, neverMessage)
	{
		if (rightClass.isSameOrBaseOf(leftPtr.class))
			this.#reportError(expr, `'${left}' is '${leftPtr.class.name}', '${op} ${rightClass.name}' would ${alwaysMessage}`);
		else if (!leftPtr.class.isSameOrBaseOf(rightClass))
			this.#reportError(expr, `'${leftPtr.class.name}' is not base class of '${rightClass.name}', '${op} ${rightClass.name}' would ${neverMessage}`);
	}

	#checkIsVar(left, def, expr, op, alwaysMessage, neverMessage)
	{
		let rightPtr;
		if (!((rightPtr = def.type) instanceof FuClassType) || rightPtr instanceof FuStorageType)
			this.#reportError(def.typeExpr, `'${op}' with non-reference type`);
		else {
			let leftPtr = left.type;
			if (rightPtr instanceof FuReadWriteClassType && !(leftPtr instanceof FuDynamicPtrType) && (rightPtr instanceof FuDynamicPtrType || !(leftPtr instanceof FuReadWriteClassType)))
				this.#reportError(def.typeExpr, `'${leftPtr}' cannot be casted to '${rightPtr}'`);
			else {
				this.#checkIsHierarchy(leftPtr, left, rightPtr.class, expr, op, alwaysMessage, neverMessage);
				let dynamic;
				if ((dynamic = rightPtr) instanceof FuDynamicPtrType) {
					left.setShared();
					dynamic.unique = false;
				}
			}
		}
	}

	#resolveIs(expr, left, right)
	{
		let leftPtr;
		if (!((leftPtr = left.type) instanceof FuClassType) || left.type instanceof FuStorageType)
			return this.#poisonError(expr, "Left hand side of the 'is' operator must be an object reference");
		let symbol;
		let klass;
		if ((symbol = right) instanceof FuSymbolReference && (klass = symbol.symbol) instanceof FuClass)
			this.#checkIsHierarchy(leftPtr, left, klass, expr, "is", "always equal 'true'", "always equal 'false'");
		else if (right instanceof FuVar) {
			const def = right;
			this.#checkIsVar(left, def, expr, "is", "always equal 'true'", "always equal 'false'");
		}
		else
			return this.#poisonError(expr, "Right hand side of the 'is' operator must be a class name");
		expr.left = left;
		expr.type = this.#host.program.system.boolType;
		return expr;
	}

	#visitBinaryExpr(expr)
	{
		let left = this.#visitExpr(expr.left);
		let right = this.#visitExpr(expr.right, expr.op == FuToken.IS);
		if (left == this.#poison || left.type == this.#poison || right == this.#poison || right.type == this.#poison)
			return this.#poison;
		let type;
		switch (expr.op) {
		case FuToken.LEFT_BRACKET:
			let klass;
			if (!((klass = left.type) instanceof FuClassType))
				return this.#poisonError(expr, "Cannot index this object");
			switch (klass.class.id) {
			case FuId.STRING_CLASS:
				this.#coerce(right, this.#host.program.system.intType);
				let stringIndexRange;
				if ((stringIndexRange = right.type) instanceof FuRangeType && stringIndexRange.max < 0)
					this.#reportError(right, "Negative index");
				else {
					let stringLiteral;
					let indexLiteral;
					if ((stringLiteral = left) instanceof FuLiteralString && (indexLiteral = right) instanceof FuLiteralLong) {
						let i = indexLiteral.value;
						if (i >= 0 && i <= 2147483647) {
							let c = stringLiteral.getAsciiAt(Number(i));
							if (c >= 0)
								return FuLiteralChar.new(c, expr.loc);
						}
					}
				}
				type = this.#host.program.system.charType;
				break;
			case FuId.ARRAY_PTR_CLASS:
			case FuId.ARRAY_STORAGE_CLASS:
			case FuId.LIST_CLASS:
				this.#coerce(right, this.#host.program.system.intType);
				let indexRange;
				if ((indexRange = right.type) instanceof FuRangeType) {
					if (indexRange.max < 0)
						this.#reportError(right, "Negative index");
					else {
						let array;
						if (klass.id != FuId.MAIN_ARGS_TYPE && (array = klass) instanceof FuArrayStorageType && indexRange.min >= array.length)
							this.#reportError(right, "Array index out of bounds");
					}
				}
				type = klass.getElementType();
				break;
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.#coerce(right, klass.getKeyType());
				type = klass.getValueType();
				break;
			default:
				return this.#poisonError(expr, "Cannot index this object");
			}
			break;
		case FuToken.PLUS:
			let leftAdd;
			let rightAdd;
			if ((leftAdd = left.type) instanceof FuRangeType && (rightAdd = right.type) instanceof FuRangeType) {
				type = FuRangeType.new(FuSema.#saturatedAdd(leftAdd.min, rightAdd.min), FuSema.#saturatedAdd(leftAdd.max, rightAdd.max));
			}
			else if (left.type instanceof FuStringType) {
				this.#coerce(right, this.#host.program.system.stringPtrType);
				let leftLiteral;
				let rightLiteral;
				if ((leftLiteral = left) instanceof FuLiteralString && (rightLiteral = right) instanceof FuLiteralString)
					return this.#host.program.system.newLiteralString(leftLiteral.value + rightLiteral.value, expr.loc);
				if (left instanceof FuInterpolatedString || right instanceof FuInterpolatedString)
					return this.#concatenate(this.#toInterpolatedString(left), this.#toInterpolatedString(right));
				type = this.#host.program.system.stringStorageType;
			}
			else
				type = this.#getNumericType(left, right);
			break;
		case FuToken.MINUS:
			let leftSub;
			let rightSub;
			if ((leftSub = left.type) instanceof FuRangeType && (rightSub = right.type) instanceof FuRangeType) {
				type = FuRangeType.new(FuSema.#saturatedSub(leftSub.min, rightSub.max), FuSema.#saturatedSub(leftSub.max, rightSub.min));
			}
			else
				type = this.#getNumericType(left, right);
			break;
		case FuToken.ASTERISK:
			let leftMul;
			let rightMul;
			if ((leftMul = left.type) instanceof FuRangeType && (rightMul = right.type) instanceof FuRangeType) {
				type = FuSema.#newRangeType(FuSema.#saturatedMul(leftMul.min, rightMul.min), FuSema.#saturatedMul(leftMul.min, rightMul.max), FuSema.#saturatedMul(leftMul.max, rightMul.min), FuSema.#saturatedMul(leftMul.max, rightMul.max));
			}
			else
				type = this.#getNumericType(left, right);
			break;
		case FuToken.SLASH:
			let leftDiv;
			let rightDiv;
			if ((leftDiv = left.type) instanceof FuRangeType && (rightDiv = right.type) instanceof FuRangeType) {
				let denMin = rightDiv.min;
				if (denMin == 0)
					denMin = 1;
				let denMax = rightDiv.max;
				if (denMax == 0)
					denMax = -1;
				type = FuSema.#newRangeType(FuSema.#saturatedDiv(leftDiv.min, denMin), FuSema.#saturatedDiv(leftDiv.min, denMax), FuSema.#saturatedDiv(leftDiv.max, denMin), FuSema.#saturatedDiv(leftDiv.max, denMax));
			}
			else
				type = this.#getNumericType(left, right);
			break;
		case FuToken.MOD:
			let leftMod;
			let rightMod;
			if ((leftMod = left.type) instanceof FuRangeType && (rightMod = right.type) instanceof FuRangeType) {
				let den = ~Math.min(rightMod.min, -rightMod.max);
				if (den < 0)
					return this.#poisonError(expr, "Mod zero");
				type = FuRangeType.new(leftMod.min >= 0 ? 0 : Math.max(leftMod.min, -den), leftMod.max < 0 ? 0 : Math.min(leftMod.max, den));
			}
			else
				type = this.#getIntegerType(left, right);
			break;
		case FuToken.AND:
		case FuToken.OR:
		case FuToken.XOR:
			type = this.#bitwiseOp(left, expr.op, right);
			break;
		case FuToken.SHIFT_LEFT:
			let leftShl;
			let rightShl;
			if ((leftShl = left.type) instanceof FuRangeType && (rightShl = right.type) instanceof FuRangeType && leftShl.min == leftShl.max && rightShl.min == rightShl.max) {
				let result = leftShl.min << rightShl.min;
				type = FuRangeType.new(result, result);
			}
			else
				type = this.#getShiftType(left, right);
			break;
		case FuToken.SHIFT_RIGHT:
			let leftShr;
			let rightShr;
			if ((leftShr = left.type) instanceof FuRangeType && (rightShr = right.type) instanceof FuRangeType) {
				let shiftMin = rightShr.min;
				let shiftMax = rightShr.max;
				if (rightShr.min < 0) {
					shiftMin = 0;
					shiftMax = 32;
				}
				type = FuRangeType.new(FuSema.#saturatedShiftRight(leftShr.min, leftShr.min < 0 ? shiftMin : shiftMax), FuSema.#saturatedShiftRight(leftShr.max, leftShr.max < 0 ? shiftMax : shiftMin));
			}
			else
				type = this.#getShiftType(left, right);
			break;
		case FuToken.EQUAL:
		case FuToken.NOT_EQUAL:
			return this.#resolveEquality(expr, left, right);
		case FuToken.LESS:
			let leftLess;
			let rightLess;
			if ((leftLess = left.type) instanceof FuRangeType && (rightLess = right.type) instanceof FuRangeType) {
				if (leftLess.max < rightLess.min)
					return this.#toLiteralBool(expr, true);
				if (leftLess.min >= rightLess.max)
					return this.#toLiteralBool(expr, false);
			}
			else
				this.#checkComparison(left, right);
			type = this.#host.program.system.boolType;
			break;
		case FuToken.LESS_OR_EQUAL:
			let leftLeq;
			let rightLeq;
			if ((leftLeq = left.type) instanceof FuRangeType && (rightLeq = right.type) instanceof FuRangeType) {
				if (leftLeq.max <= rightLeq.min)
					return this.#toLiteralBool(expr, true);
				if (leftLeq.min > rightLeq.max)
					return this.#toLiteralBool(expr, false);
			}
			else
				this.#checkComparison(left, right);
			type = this.#host.program.system.boolType;
			break;
		case FuToken.GREATER:
			let leftGreater;
			let rightGreater;
			if ((leftGreater = left.type) instanceof FuRangeType && (rightGreater = right.type) instanceof FuRangeType) {
				if (leftGreater.min > rightGreater.max)
					return this.#toLiteralBool(expr, true);
				if (leftGreater.max <= rightGreater.min)
					return this.#toLiteralBool(expr, false);
			}
			else
				this.#checkComparison(left, right);
			type = this.#host.program.system.boolType;
			break;
		case FuToken.GREATER_OR_EQUAL:
			let leftGeq;
			let rightGeq;
			if ((leftGeq = left.type) instanceof FuRangeType && (rightGeq = right.type) instanceof FuRangeType) {
				if (leftGeq.min >= rightGeq.max)
					return this.#toLiteralBool(expr, true);
				if (leftGeq.max < rightGeq.min)
					return this.#toLiteralBool(expr, false);
			}
			else
				this.#checkComparison(left, right);
			type = this.#host.program.system.boolType;
			break;
		case FuToken.COND_AND:
			this.#coerce(left, this.#host.program.system.boolType);
			this.#coerce(right, this.#host.program.system.boolType);
			if (left instanceof FuLiteralTrue)
				return right;
			if (left instanceof FuLiteralFalse || right instanceof FuLiteralTrue)
				return left;
			type = this.#host.program.system.boolType;
			break;
		case FuToken.COND_OR:
			this.#coerce(left, this.#host.program.system.boolType);
			this.#coerce(right, this.#host.program.system.boolType);
			if (left instanceof FuLiteralTrue || right instanceof FuLiteralFalse)
				return left;
			if (left instanceof FuLiteralFalse)
				return right;
			type = this.#host.program.system.boolType;
			break;
		case FuToken.ASSIGN:
			this.#checkLValue(left);
			this.#coercePermanent(right, left.type);
			let symbol;
			let storageDef;
			if (left.type instanceof FuStorageType && right instanceof FuSymbolReference && !((symbol = left) instanceof FuSymbolReference && (storageDef = symbol.symbol) instanceof FuNamedValue && storageDef.isAssignableStorage()))
				this.#reportError(right, "Cannot copy object storage");
			this.#setSharedAssign(left, right);
			expr.left = left;
			expr.right = right;
			expr.type = left.type;
			return expr;
		case FuToken.ADD_ASSIGN:
			this.#checkLValue(left);
			if (left.type.id == FuId.STRING_STORAGE_TYPE)
				this.#coerce(right, this.#host.program.system.stringPtrType);
			else if (left.type.id == FuId.STRING_PTR_TYPE)
				this.#reportError(left, `'${left}' is 'string', concatenation requires 'string()'`);
			else {
				this.#coerce(left, this.#host.program.system.doubleType);
				this.#coerce(right, left.type);
			}
			expr.left = left;
			expr.right = right;
			expr.type = left.type;
			return expr;
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
			this.#checkLValue(left);
			this.#coerce(left, this.#host.program.system.doubleType);
			this.#coerce(right, left.type);
			expr.left = left;
			expr.right = right;
			expr.type = left.type;
			return expr;
		case FuToken.MOD_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			this.#checkLValue(left);
			this.#coerce(left, this.#host.program.system.intType);
			this.#coerce(right, this.#host.program.system.intType);
			expr.left = left;
			expr.right = right;
			expr.type = left.type;
			return expr;
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
			this.#checkLValue(left);
			if (!this.#isEnumOp(left, right)) {
				this.#coerce(left, this.#host.program.system.intType);
				this.#coerce(right, this.#host.program.system.intType);
			}
			expr.left = left;
			expr.right = right;
			expr.type = left.type;
			return expr;
		case FuToken.IS:
			return this.#resolveIs(expr, left, right);
		default:
			throw new Error();
		}
		let range;
		if ((range = type) instanceof FuRangeType && range.min == range.max)
			return this.#toLiteralLong(expr, BigInt(range.min));
		return Object.assign(new FuBinaryExpr(), { loc: expr.loc, left: left, op: expr.op, right: right, type: type });
	}

	#tryGetPtr(type, nullable)
	{
		if (type.id == FuId.STRING_STORAGE_TYPE)
			return nullable ? this.#host.program.system.stringNullablePtrType : this.#host.program.system.stringPtrType;
		let storage;
		if ((storage = type) instanceof FuStorageType)
			return Object.assign(new FuReadWriteClassType(), { class: storage.class.id == FuId.ARRAY_STORAGE_CLASS ? this.#host.program.system.arrayPtrClass : storage.class, nullable: nullable, typeArg0: storage.typeArg0, typeArg1: storage.typeArg1 });
		let ptr;
		if (nullable && (ptr = type) instanceof FuClassType && !ptr.nullable) {
			let result;
			if (type instanceof FuDynamicPtrType)
				result = new FuDynamicPtrType();
			else if (type instanceof FuReadWriteClassType)
				result = new FuReadWriteClassType();
			else
				result = new FuClassType();
			result.class = ptr.class;
			result.nullable = true;
			result.typeArg0 = ptr.typeArg0;
			result.typeArg1 = ptr.typeArg1;
			return result;
		}
		return type;
	}

	#getCommonType(left, right)
	{
		let leftRange;
		let rightRange;
		if ((leftRange = left.type) instanceof FuRangeType && (rightRange = right.type) instanceof FuRangeType)
			return FuSema.#union(leftRange, rightRange);
		let nullable = left.type.nullable || right.type.nullable;
		let ptr = this.#tryGetPtr(left.type, nullable);
		if (ptr.isAssignableFrom(right.type))
			return ptr;
		ptr = this.#tryGetPtr(right.type, nullable);
		if (ptr.isAssignableFrom(left.type))
			return ptr;
		let leftClass;
		let rightClass;
		if ((leftClass = left.type) instanceof FuClassType && (rightClass = right.type) instanceof FuClassType && leftClass.equalTypeArguments(rightClass)) {
			let klass = leftClass.class.getLowestCommonAncestor(rightClass.class);
			if (klass != null) {
				let result;
				if (!(leftClass instanceof FuReadWriteClassType) || !(rightClass instanceof FuReadWriteClassType))
					result = new FuClassType();
				else if (leftClass instanceof FuDynamicPtrType && rightClass instanceof FuDynamicPtrType)
					result = new FuDynamicPtrType();
				else
					result = new FuReadWriteClassType();
				result.class = klass;
				result.nullable = nullable;
				result.typeArg0 = leftClass.typeArg0;
				result.typeArg1 = leftClass.typeArg1;
				return result;
			}
		}
		return this.#poisonError(left, `Incompatible types: '${left.type}' and '${right.type}'`);
	}

	#visitSelectExpr(expr)
	{
		let cond = this.#resolveBool(expr.cond);
		let onTrue = this.#visitExpr(expr.onTrue);
		let onFalse = this.#visitExpr(expr.onFalse);
		if (onTrue == this.#poison || onTrue.type == this.#poison || onFalse == this.#poison || onFalse.type == this.#poison)
			return this.#poison;
		let type = this.#getCommonType(onTrue, onFalse);
		this.#coerce(onTrue, type);
		this.#coerce(onFalse, type);
		if (cond instanceof FuLiteralTrue)
			return onTrue;
		if (cond instanceof FuLiteralFalse)
			return onFalse;
		return Object.assign(new FuSelectExpr(), { loc: expr.loc, cond: cond, onTrue: onTrue, onFalse: onFalse, type: type });
	}

	#evalType(generic, type)
	{
		switch (type.id) {
		case FuId.TYPE_PARAM0:
			return generic.typeArg0;
		case FuId.TYPE_PARAM0_NOT_FINAL:
			return generic.typeArg0.isFinal() ? null : generic.typeArg0;
		case FuId.TYPE_PARAM1:
			return generic.typeArg1;
		default:
			break;
		}
		let collection;
		if ((collection = type) instanceof FuClassType && collection.class.typeParameterCount == 1 && collection.typeArg0.id == FuId.TYPE_PARAM0) {
			let result = type instanceof FuReadWriteClassType ? new FuReadWriteClassType() : new FuClassType();
			result.class = collection.class;
			result.typeArg0 = generic.typeArg0;
			return result;
		}
		return type;
	}

	#canCall(obj, method, arguments_)
	{
		let param = method.firstParameter();
		for (const arg of arguments_) {
			if (param == null)
				return false;
			let type = param.type;
			let generic;
			if (obj != null && (generic = obj.type) instanceof FuClassType)
				type = this.#evalType(generic, type);
			if (!type.isAssignableFrom(arg.type))
				return false;
			param = param.nextVar();
		}
		return param == null || param.value != null;
	}

	static #methodHasThrows(method, exception)
	{
		return method.throws.some(symbol => {
			let klass;
			return (klass = symbol.symbol) instanceof FuClass && klass.isSameOrBaseOf(exception);
		}
		);
	}

	#resolveCallWithArguments(expr, arguments_)
	{
		let symbol;
		if (!((symbol = this.#visitExpr(expr.method)) instanceof FuSymbolReference))
			return this.#poison;
		let method;
		if (symbol.symbol == null)
			return this.#poison;
		else if (symbol.symbol instanceof FuMethod) {
			const m = symbol.symbol;
			method = m;
		}
		else if (symbol.symbol instanceof FuMethodGroup) {
			const group = symbol.symbol;
			method = group.methods[0];
			if (!this.#canCall(symbol.left, method, arguments_))
				method = group.methods[1];
		}
		else
			return this.#poisonError(symbol, "Expected a method");
		if (!method.isStatic() && method.isMutator()) {
			if (symbol.left == null) {
				if (!this.#currentMethod.isMutator())
					this.#reportError(expr.method, `Cannot call mutating method '${method.name}' from a non-mutating method`);
			}
			else {
				let baseRef;
				if ((baseRef = symbol.left) instanceof FuSymbolReference && baseRef.symbol.id == FuId.BASE_PTR) {
				}
				else if (symbol.left.type instanceof FuStorageType)
					this.#checkLValue(symbol.left);
				else if (!(symbol.left.type instanceof FuReadWriteClassType)) {
					switch (method.id) {
					case FuId.INT_TRY_PARSE:
					case FuId.N_INT_TRY_PARSE:
					case FuId.LONG_TRY_PARSE:
					case FuId.FLOAT_TRY_PARSE:
					case FuId.DOUBLE_TRY_PARSE:
						let varRef;
						let def;
						if ((varRef = symbol.left) instanceof FuSymbolReference && (def = varRef.symbol) instanceof FuVar)
							def.isAssigned = true;
						break;
					default:
						this.#reportError(symbol.left, `Cannot call mutating method '${method.name}' on a read-only reference`);
						break;
					}
				}
			}
		}
		let i = 0;
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			let type = param.type;
			let generic;
			if (symbol.left != null && (generic = symbol.left.type) instanceof FuClassType) {
				type = this.#evalType(generic, type);
				if (type == null)
					continue;
			}
			if (i >= arguments_.length) {
				if (param.value != null)
					break;
				return this.#poisonError(expr, `Too few arguments for '${method.name}'`);
			}
			let arg = arguments_[i++];
			let lambda;
			if (type.id == FuId.TYPE_PARAM0_PREDICATE && (lambda = arg) instanceof FuLambdaExpr) {
				lambda.first.type = symbol.left.type.asClassType().typeArg0;
				this.#openScope(lambda);
				lambda.body = this.#visitExpr(lambda.body);
				this.#closeScope();
				this.#coerce(lambda.body, this.#host.program.system.boolType);
				this.#coerce(lambda.body, this.#host.program.system.boolType);
			}
			else {
				this.#coerce(arg, type);
				if (type instanceof FuDynamicPtrType)
					arg.setShared();
			}
		}
		if (i < arguments_.length)
			return this.#poisonError(arguments_[i], `Too many arguments for '${method.name}'`);
		for (const exceptionDecl of method.throws) {
			if (this.#currentMethod == null) {
				this.#reportError(expr.method, `Cannot call method '${method.name}' here because it is marked 'throws'`);
				break;
			}
			let exception;
			if ((exception = exceptionDecl.symbol) instanceof FuClass && !FuSema.#methodHasThrows(this.#currentMethod, exception))
				this.#reportError(expr.method, `Method marked 'throws ${exception.name}' called from a method without it`);
		}
		symbol.symbol = method;
		let ret;
		if (method.isStatic() && (ret = method.body) instanceof FuReturn && arguments_.every(arg => arg instanceof FuLiteral) && !this.#currentPureMethods.has(method)) {
			this.#currentPureMethods.add(method);
			i = 0;
			for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
				if (i < arguments_.length)
					this.#currentPureArguments[param] = arguments_[i++];
				else
					this.#currentPureArguments[param] = param.value;
			}
			let callSite = this.#currentScope;
			ret.parent = method.parameters;
			this.#currentScope = ret;
			let result = this.#visitExpr(ret.value);
			this.#currentScope = callSite;
			for (let param = method.firstParameter(); param != null; param = param.nextVar())
				delete this.#currentPureArguments[param];
			this.#currentPureMethods.delete(method);
			if (result instanceof FuLiteral)
				return result;
		}
		if (this.#currentMethod != null)
			this.#currentMethod.calls.add(method);
		if (Object.keys(this.#currentPureArguments).length == 0) {
			expr.method = symbol;
			let type = method.type;
			let generic;
			if (symbol.left != null && (generic = symbol.left.type) instanceof FuClassType)
				type = this.#evalType(generic, type);
			else if (arguments_.some(arg => arg.type == null)) {
			}
			else if (type.id == FuId.FLOATING_TYPE)
				type = arguments_.some(arg => arg.type.id == FuId.DOUBLE_TYPE) ? this.#host.program.system.doubleType : this.#host.program.system.floatType;
			else if (type.id == FuId.NUMERIC_TYPE) {
				type = arguments_.some(arg => arg.type.id == FuId.DOUBLE_TYPE) ? this.#host.program.system.doubleType : arguments_.some(arg => arg.type.id == FuId.FLOAT_TYPE) ? this.#host.program.system.floatType : arguments_.some(arg => arg.type.id == FuId.LONG_TYPE) ? this.#host.program.system.longType : arguments_.some(arg => arg.type.id == FuId.N_INT_TYPE) ? this.#host.program.system.nIntType : this.#host.program.system.intType;
			}
			expr.type = type;
		}
		if (method.id == FuId.ENUM_TO_INT && symbol.left.isConst(false))
			return this.#toLiteralLong(expr, BigInt(symbol.left.intValue()));
		return expr;
	}

	#visitCallExpr(expr)
	{
		if (Object.keys(this.#currentPureArguments).length == 0) {
			let arguments_ = expr.arguments_;
			for (let i = 0; i < arguments_.length; i++) {
				if (!(arguments_[i] instanceof FuLambdaExpr))
					arguments_[i] = this.#visitExpr(arguments_[i]);
			}
			return this.#resolveCallWithArguments(expr, arguments_);
		}
		else {
			const arguments_ = [];
			for (const arg of expr.arguments_)
				arguments_.push(this.#visitExpr(arg));
			return this.#resolveCallWithArguments(expr, arguments_);
		}
	}

	#resolveObjectLiteral(klass, init)
	{
		for (const item of init.items) {
			let field = item;
			console.assert(field.op == FuToken.ASSIGN);
			let symbol = field.left;
			this.#lookup(symbol, klass.class);
			let member;
			if ((member = symbol.symbol) instanceof FuField) {
				field.right = this.#visitExpr(field.right);
				this.#coerce(field.right, symbol.type);
				this.#setSharedAssign(field.left, field.right);
				this.#addCppFriend(member);
			}
			else
				this.#reportError(field.left, "Expected a field");
		}
	}

	static #initUnique(varOrField)
	{
		let dynamic;
		if ((dynamic = varOrField.type) instanceof FuDynamicPtrType) {
			if (varOrField.value == null || varOrField.value.isUnique())
				dynamic.unique = true;
			else
				varOrField.value.setShared();
		}
	}

	#visitVar(expr)
	{
		let type = this.#resolveType(expr);
		if (expr.value != null) {
			let storage;
			let init;
			if ((storage = type) instanceof FuStorageType && (init = expr.value) instanceof FuAggregateInitializer)
				this.#resolveObjectLiteral(storage, init);
			else {
				expr.value = this.#visitExpr(expr.value);
				if (type instanceof FuStorageType) {
					let array;
					if ((array = type) instanceof FuArrayStorageType) {
						type = array.getElementType();
						let literal;
						if (!((literal = expr.value) instanceof FuLiteral) || !literal.isDefaultValue())
							this.#reportError(expr.value, "Only null, zero and false supported as an array initializer");
					}
					else if (expr.value instanceof FuLiteralNull) {
						this.#currentScope.add(expr);
						return;
					}
					else if (expr.value instanceof FuSymbolReference)
						this.#reportError(expr.value, "Cannot copy object storage");
				}
				this.#coercePermanent(expr.value, type);
			}
		}
		FuSema.#initUnique(expr);
		this.#currentScope.add(expr);
	}

	#visitExpr(expr, allowScope = false)
	{
		if (expr instanceof FuAggregateInitializer) {
			const aggregate = expr;
			let items = aggregate.items;
			for (let i = 0; i < items.length; i++)
				items[i] = this.#visitExpr(items[i]);
			return expr;
		}
		else if (expr instanceof FuLiteral)
			return expr;
		else if (expr instanceof FuInterpolatedString) {
			const interpolated = expr;
			return this.#visitInterpolatedString(interpolated);
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			expr = this.#visitSymbolReference(symbol);
			if (!allowScope && expr == symbol && !(symbol.symbol instanceof FuNamedValue)) {
				this.#reportError(symbol, `'${symbol}' is not an expression`);
				return this.#poison;
			}
			return expr;
		}
		else if (expr instanceof FuPrefixExpr) {
			const prefix = expr;
			return this.#visitPrefixExpr(prefix);
		}
		else if (expr instanceof FuPostfixExpr) {
			const postfix = expr;
			return this.#visitPostfixExpr(postfix);
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			return this.#visitBinaryExpr(binary);
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			return this.#visitSelectExpr(select);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			return this.#visitCallExpr(call);
		}
		else if (expr instanceof FuVar) {
			const def = expr;
			this.#visitVar(def);
			return expr;
		}
		else {
			if (expr == this.#poison)
				return expr;
			throw new Error();
		}
	}

	#resolveBool(expr)
	{
		expr = this.#visitExpr(expr);
		this.#coerce(expr, this.#host.program.system.boolType);
		return expr;
	}

	static #createClassPtr(klass, ptrModifier, nullable)
	{
		let ptr;
		switch (ptrModifier) {
		case FuToken.END_OF_FILE:
			ptr = new FuClassType();
			break;
		case FuToken.EXCLAMATION_MARK:
			ptr = new FuReadWriteClassType();
			break;
		case FuToken.HASH:
			ptr = new FuDynamicPtrType();
			break;
		default:
			throw new Error();
		}
		ptr.class = klass;
		ptr.nullable = nullable;
		return ptr;
	}

	#fillGenericClass(result, klass, typeArgExprs)
	{
		const typeArgs = [];
		for (const typeArgExpr of typeArgExprs.items)
			typeArgs.push(this.#toType(typeArgExpr, false));
		if (typeArgs.length != klass.typeParameterCount) {
			this.#reportError(typeArgExprs, `Expected ${klass.typeParameterCount} type arguments for '${klass.name}', got ${typeArgs.length}`);
			return;
		}
		result.class = klass;
		result.typeArg0 = typeArgs[0];
		if (typeArgs.length == 2)
			result.typeArg1 = typeArgs[1];
	}

	#expectNoPtrModifier(expr, ptrModifier, nullable)
	{
		if (ptrModifier != FuToken.END_OF_FILE)
			this.#reportError(expr, `Unexpected ${FuLexer.tokenToString(ptrModifier)} on a non-reference type`);
		if (nullable) {
			this.#reportError(expr, "Nullable value types not supported");
			return false;
		}
		return ptrModifier == FuToken.END_OF_FILE;
	}

	#toBaseType(expr, ptrModifier, nullable)
	{
		if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			let type;
			if ((type = this.#host.program.tryLookup(symbol.name, true)) instanceof FuType) {
				symbol.symbol = type;
				let klass;
				if ((klass = type) instanceof FuClass) {
					if (klass.id == FuId.MATCH_CLASS && ptrModifier != FuToken.END_OF_FILE)
						this.#reportError(expr, "Read-write references to the built-in class Match are not supported");
					let ptr = FuSema.#createClassPtr(klass, ptrModifier, nullable);
					let typeArgExprs;
					if ((typeArgExprs = symbol.left) instanceof FuAggregateInitializer)
						this.#fillGenericClass(ptr, klass, typeArgExprs);
					else if (symbol.left != null)
						return this.#poisonError(expr, "Invalid type");
					else
						ptr.name = klass.name;
					ptr.loc = expr.loc;
					return ptr;
				}
				else if (symbol.left != null)
					return this.#poisonError(expr, "Invalid type");
				if (type.id == FuId.STRING_PTR_TYPE && nullable) {
					type = this.#host.program.system.stringNullablePtrType;
					nullable = false;
				}
				else if (type.id == FuId.REGEX_OPTIONS_ENUM)
					this.#host.program.regexOptionsEnum = true;
				return this.#expectNoPtrModifier(expr, ptrModifier, nullable) ? type : this.#poison;
			}
			return this.#poisonError(expr, `Type '${symbol.name}' not found`);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			if (!this.#expectNoPtrModifier(expr, ptrModifier, nullable))
				return this.#poison;
			if (call.arguments_.length != 0)
				return this.#poisonError(call, "Expected empty parentheses for storage type");
			let typeArgExprs2;
			if ((typeArgExprs2 = call.method.left) instanceof FuAggregateInitializer) {
				let klass;
				if ((klass = this.#host.program.tryLookup(call.method.name, true)) instanceof FuClass) {
					let storage = new FuStorageType();
					this.#fillGenericClass(storage, klass, typeArgExprs2);
					return storage;
				}
				return this.#poisonError(typeArgExprs2, `'${call.method.name}' is not a class`);
			}
			else if (call.method.left != null)
				return this.#poisonError(expr, "Invalid type");
			if (call.method.name == "string")
				return this.#host.program.system.stringStorageType;
			let klass2;
			if ((klass2 = this.#host.program.tryLookup(call.method.name, true)) instanceof FuClass) {
				this.#checkInstantiable(klass2, expr);
				call.method.symbol = klass2;
				return Object.assign(new FuStorageType(), { class: klass2 });
			}
			return this.#poisonError(expr, `Class '${call.method.name}' not found`);
		}
		else
			return this.#poisonError(expr, "Invalid type");
	}

	#toType(expr, dynamic)
	{
		let nullable;
		let ptrModifier;
		let outerArray = null;
		let innerArray = null;
		for (;;) {
			let question;
			if ((question = expr) instanceof FuPostfixExpr && question.op == FuToken.QUESTION_MARK) {
				expr = question.inner;
				nullable = true;
			}
			else
				nullable = false;
			let postfix;
			if ((postfix = expr) instanceof FuPostfixExpr && (postfix.op == FuToken.EXCLAMATION_MARK || postfix.op == FuToken.HASH)) {
				expr = postfix.inner;
				ptrModifier = postfix.op;
			}
			else
				ptrModifier = FuToken.END_OF_FILE;
			let binary;
			if ((binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.LEFT_BRACKET) {
				if (binary.right != null) {
					if (!this.#expectNoPtrModifier(expr, ptrModifier, nullable))
						return this.#poison;
					let lengthExpr = this.#visitExpr(binary.right);
					let arrayStorage = Object.assign(new FuArrayStorageType(), { class: this.#host.program.system.arrayStorageClass, typeArg0: outerArray, lengthExpr: lengthExpr, length: 0 });
					if (this.#coerce(lengthExpr, this.#host.program.system.intType) && (!dynamic || binary.left.isIndexing())) {
						let literal;
						if ((literal = lengthExpr) instanceof FuLiteralLong) {
							let length = literal.value;
							if (length < 0)
								this.#reportError(expr, "Expected non-negative integer");
							else if (length > 2147483647)
								this.#reportError(expr, "Integer too big");
							else
								arrayStorage.length = Number(length);
						}
						else
							this.#reportError(lengthExpr, "Expected constant value");
					}
					outerArray = arrayStorage;
				}
				else {
					let elementType = outerArray;
					outerArray = FuSema.#createClassPtr(this.#host.program.system.arrayPtrClass, ptrModifier, nullable);
					outerArray.typeArg0 = elementType;
				}
				if (innerArray == null)
					innerArray = outerArray;
				expr = binary.left;
			}
			else
				break;
		}
		let baseType = this.#toBaseType(expr, ptrModifier, nullable);
		if (outerArray == null)
			return baseType;
		innerArray.typeArg0 = baseType;
		return outerArray;
	}

	#resolveType(def)
	{
		def.type = this.#toType(def.typeExpr, false);
		return def.type;
	}

	#visitAssert(statement)
	{
		statement.cond = this.#resolveBool(statement.cond);
		if (statement.message != null) {
			statement.message = this.#visitExpr(statement.message);
			if (!(statement.message.type instanceof FuStringType))
				this.#reportError(statement.message, "The second argument of 'assert' must be a string");
		}
	}

	#resolveStatements(statements)
	{
		let reachable = true;
		for (const statement of statements) {
			let konst;
			if ((konst = statement) instanceof FuConst) {
				this.#resolveConst(konst);
				this.#currentScope.add(konst);
				if (konst.type instanceof FuArrayStorageType) {
					let klass = this.#getCurrentContainer();
					let last = null;
					for (const previous of klass.constArrays) {
						if (previous.name == konst.name && previous.inMethod == konst.inMethod)
							last = previous;
					}
					if (last != null) {
						if (last.inMethodIndex == 0)
							last.inMethodIndex = 1;
						konst.inMethodIndex = last.inMethodIndex + 1;
					}
					klass.constArrays.push(konst);
				}
			}
			else
				this.#visitStatement(statement);
			if (!reachable) {
				this.#reportError(statement, "Unreachable statement");
				return false;
			}
			reachable = statement.completesNormally();
		}
		return reachable;
	}

	#checkInitialized(def)
	{
		if (def.type == this.#poison || def.isAssigned)
			return;
		if (def.type instanceof FuStorageType ? !(def.type instanceof FuArrayStorageType) && def.value instanceof FuLiteralNull : def.value == null)
			this.#reportError(def, "Uninitialized variable");
	}

	#visitBlock(statement)
	{
		this.#openScope(statement);
		statement.setCompletesNormally(this.#resolveStatements(statement.statements));
		for (let symbol = statement.first; symbol != null; symbol = symbol.next) {
			let def;
			if ((def = symbol) instanceof FuVar)
				this.#checkInitialized(def);
		}
		this.#closeScope();
	}

	#resolveLoopCond(statement)
	{
		if (statement.cond != null) {
			statement.cond = this.#resolveBool(statement.cond);
			statement.setCompletesNormally(!(statement.cond instanceof FuLiteralTrue));
		}
		else
			statement.setCompletesNormally(false);
	}

	#visitDoWhile(statement)
	{
		this.#openScope(statement);
		this.#resolveLoopCond(statement);
		this.#visitStatement(statement.body);
		this.#closeScope();
	}

	#visitFor(statement)
	{
		this.#openScope(statement);
		if (statement.init != null)
			this.#visitStatement(statement.init);
		this.#resolveLoopCond(statement);
		if (statement.advance != null)
			this.#visitStatement(statement.advance);
		let indVar;
		let cond;
		let limitSymbol;
		if ((indVar = statement.init) instanceof FuVar && indVar.type instanceof FuIntegerType && indVar.value != null && (cond = statement.cond) instanceof FuBinaryExpr && cond.left.isReferenceTo(indVar) && (cond.right instanceof FuLiteral || ((limitSymbol = cond.right) instanceof FuSymbolReference && limitSymbol.symbol instanceof FuVar)) && statement.advance != null) {
			let step = 0n;
			let unary;
			let binary;
			let literalStep;
			if ((unary = statement.advance) instanceof FuUnaryExpr && unary.inner != null && unary.inner.isReferenceTo(indVar)) {
				switch (unary.op) {
				case FuToken.INCREMENT:
					step = 1n;
					break;
				case FuToken.DECREMENT:
					step = -1n;
					break;
				default:
					break;
				}
			}
			else if ((binary = statement.advance) instanceof FuBinaryExpr && binary.left.isReferenceTo(indVar) && (literalStep = binary.right) instanceof FuLiteralLong) {
				switch (binary.op) {
				case FuToken.ADD_ASSIGN:
					step = literalStep.value;
					break;
				case FuToken.SUB_ASSIGN:
					step = -literalStep.value;
					break;
				default:
					break;
				}
			}
			if ((step > 0 && (cond.op == FuToken.LESS || cond.op == FuToken.LESS_OR_EQUAL)) || (step < 0 && (cond.op == FuToken.GREATER || cond.op == FuToken.GREATER_OR_EQUAL))) {
				statement.isRange = true;
				statement.rangeStep = step;
				statement.isIndVarUsed = false;
			}
		}
		this.#visitStatement(statement.body);
		let initVar;
		if ((initVar = statement.init) instanceof FuVar)
			this.#checkInitialized(initVar);
		this.#closeScope();
	}

	#visitForeach(statement)
	{
		this.#openScope(statement);
		let element = statement.getVar();
		this.#resolveType(element);
		statement.collection = this.#visitExpr(statement.collection);
		if (statement.collection != this.#poison) {
			let klass;
			if ((klass = statement.collection.type) instanceof FuClassType) {
				switch (klass.class.id) {
				case FuId.STRING_CLASS:
					if (statement.count() != 1 || !element.type.isAssignableFrom(this.#host.program.system.intType))
						this.#reportError(element.typeExpr, "Expected 'int' iterator variable");
					break;
				case FuId.ARRAY_STORAGE_CLASS:
				case FuId.LIST_CLASS:
				case FuId.HASH_SET_CLASS:
				case FuId.SORTED_SET_CLASS:
					if (statement.count() != 1)
						this.#reportError(statement.getValueVar(), "Expected one iterator variable");
					else if (!element.type.isAssignableFrom(klass.getElementType()))
						this.#reportError(element.typeExpr, `Cannot convert '${klass.getElementType()}' to '${element.type}'`);
					break;
				case FuId.DICTIONARY_CLASS:
				case FuId.SORTED_DICTIONARY_CLASS:
				case FuId.ORDERED_DICTIONARY_CLASS:
					if (statement.count() != 2)
						this.#reportError(element, "Expected '(TKey key, TValue value)' iterator");
					else {
						let value = statement.getValueVar();
						this.#resolveType(value);
						if (!element.type.isAssignableFrom(klass.getKeyType()))
							this.#reportError(element, `Cannot convert '${klass.getKeyType()}' to '${element.type}'`);
						if (!value.type.isAssignableFrom(klass.getValueType()))
							this.#reportError(value, `Cannot convert '${klass.getValueType()}' to '${value.type}'`);
					}
					break;
				default:
					this.#reportError(statement.collection, `'foreach' invalid on '${klass.class.name}'`);
					break;
				}
			}
			else
				this.#reportError(statement.collection, `'foreach' invalid on '${statement.collection.type}'`);
		}
		statement.setCompletesNormally(true);
		this.#visitStatement(statement.body);
		this.#closeScope();
	}

	#visitIf(statement)
	{
		statement.cond = this.#resolveBool(statement.cond);
		this.#visitStatement(statement.onTrue);
		if (statement.onFalse != null) {
			this.#visitStatement(statement.onFalse);
			statement.setCompletesNormally(statement.onTrue.completesNormally() || statement.onFalse.completesNormally());
		}
		else
			statement.setCompletesNormally(true);
	}

	#visitLock(statement)
	{
		statement.lock = this.#visitExpr(statement.lock);
		this.#coerce(statement.lock, this.#host.program.system.lockPtrType);
		this.#visitStatement(statement.body);
	}

	#visitReturn(statement)
	{
		if (this.#currentMethod.type.id == FuId.VOID_TYPE) {
			if (statement.value != null)
				this.#reportError(statement.value, "Void method cannot return a value");
		}
		else if (statement.value == null)
			this.#reportError(statement, "Missing return value");
		else {
			this.#openScope(statement);
			statement.value = this.#visitExpr(statement.value);
			this.#coercePermanent(statement.value, this.#currentMethod.type);
			if (this.#currentMethod.type instanceof FuDynamicPtrType)
				statement.value.setShared();
			let symbol;
			let local;
			if ((symbol = statement.value) instanceof FuSymbolReference && (local = symbol.symbol) instanceof FuVar && ((local.type.isFinal() && !(this.#currentMethod.type instanceof FuStorageType)) || (local.type.id == FuId.STRING_STORAGE_TYPE && this.#currentMethod.type.id != FuId.STRING_STORAGE_TYPE)))
				this.#reportError(symbol, "Returning dangling reference to local storage");
			this.#closeScope();
		}
	}

	#resolveCaseType(statement, switchPtr, value)
	{
		{
			const fuSwitchValue = this.#visitExpr(value, true);
			let symbol;
			let klass;
			if (fuSwitchValue instanceof FuLiteralNull) {
			}
			else if ((symbol = fuSwitchValue) instanceof FuSymbolReference && (klass = symbol.symbol) instanceof FuClass)
				this.#checkIsHierarchy(switchPtr, statement.value, klass, value, "case", "always match", "never match");
			else if (fuSwitchValue instanceof FuVar) {
				const def = this.#visitExpr(value, true);
				this.#checkIsVar(statement.value, def, def, "case", "always match", "never match");
			}
			else
				this.#reportError(value, "Expected 'case Class'");
		}
	}

	#visitSwitch(statement)
	{
		this.#openScope(statement);
		statement.value = this.#visitExpr(statement.value);
		if (statement.value != this.#poison && statement.value.type != this.#poison) {
			{
				const fuSwitchValue = statement.value.type;
				let i;
				let klass;
				if ((i = fuSwitchValue) instanceof FuIntegerType && i.id != FuId.LONG_TYPE) {
				}
				else if (fuSwitchValue instanceof FuEnum) {
				}
				else if ((klass = fuSwitchValue) instanceof FuClassType && !(klass instanceof FuStorageType)) {
				}
				else
					this.#reportError(statement.value, `'switch' on type '${statement.value.type}' - expected 'int', 'enum', 'string' or object reference`);
			}
		}
		statement.setCompletesNormally(false);
		for (const kase of statement.cases) {
			if (statement.value != this.#poison) {
				for (let i = 0; i < kase.values.length; i++) {
					let value = kase.values[i];
					let switchPtr;
					if ((switchPtr = statement.value.type) instanceof FuClassType && switchPtr.class.id != FuId.STRING_CLASS) {
						let when1;
						if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
							this.#resolveCaseType(statement, switchPtr, when1.left);
							when1.right = this.#resolveBool(when1.right);
						}
						else
							this.#resolveCaseType(statement, switchPtr, value);
					}
					else {
						let when1;
						if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
							when1.left = this.#foldConst(when1.left);
							this.#coerce(when1.left, statement.value.type);
							when1.right = this.#resolveBool(when1.right);
						}
						else {
							kase.values[i] = this.#foldConst(value);
							this.#coerce(kase.values[i], statement.value.type);
						}
					}
				}
			}
			if (this.#resolveStatements(kase.body))
				this.#reportError(kase.body.at(-1), "'case' must end with 'break', 'continue', 'return' or 'throw'");
		}
		if (statement.defaultBody.length > 0) {
			let reachable = this.#resolveStatements(statement.defaultBody);
			if (reachable)
				this.#reportError(statement.defaultBody.at(-1), "'default' must end with 'break', 'continue', 'return' or 'throw'");
		}
		this.#closeScope();
	}

	#resolveException(symbol)
	{
		if (this.#visitSymbolReference(symbol) instanceof FuSymbolReference && symbol.symbol instanceof FuClass && symbol.symbol.id == FuId.EXCEPTION_CLASS) {
		}
		else
			this.#reportError(symbol, "Expected an exception class");
	}

	#visitThrow(statement)
	{
		this.#resolveException(statement.class);
		let klass;
		if ((klass = statement.class.symbol) instanceof FuClass && !FuSema.#methodHasThrows(this.#currentMethod, klass))
			this.#reportError(statement, `Method must be marked 'throws ${klass.name}'`);
		if (statement.message != null) {
			statement.message = this.#visitExpr(statement.message);
			if (!(statement.message.type instanceof FuStringType))
				this.#reportError(statement.message, "Exception accepts a string argument");
		}
	}

	#visitWhile(statement)
	{
		this.#openScope(statement);
		this.#resolveLoopCond(statement);
		this.#visitStatement(statement.body);
		this.#closeScope();
	}

	#visitStatement(statement)
	{
		if (statement instanceof FuAssert) {
			const asrt = statement;
			this.#visitAssert(asrt);
		}
		else if (statement instanceof FuBlock) {
			const block = statement;
			this.#visitBlock(block);
		}
		else if (statement instanceof FuBreak) {
			const brk = statement;
			brk.loopOrSwitch.setCompletesNormally(true);
		}
		else if (statement instanceof FuContinue || statement instanceof FuNative) {
		}
		else if (statement instanceof FuDoWhile) {
			const doWhile = statement;
			this.#visitDoWhile(doWhile);
		}
		else if (statement instanceof FuFor) {
			const forLoop = statement;
			this.#visitFor(forLoop);
		}
		else if (statement instanceof FuForeach) {
			const foreachLoop = statement;
			this.#visitForeach(foreachLoop);
		}
		else if (statement instanceof FuIf) {
			const ifStatement = statement;
			this.#visitIf(ifStatement);
		}
		else if (statement instanceof FuLock) {
			const lockStatement = statement;
			this.#visitLock(lockStatement);
		}
		else if (statement instanceof FuReturn) {
			const ret = statement;
			this.#visitReturn(ret);
		}
		else if (statement instanceof FuSwitch) {
			const switchStatement = statement;
			this.#visitSwitch(switchStatement);
		}
		else if (statement instanceof FuThrow) {
			const throwStatement = statement;
			this.#visitThrow(throwStatement);
		}
		else if (statement instanceof FuWhile) {
			const whileStatement = statement;
			this.#visitWhile(whileStatement);
		}
		else if (statement instanceof FuExpr) {
			const expr = statement;
			this.#visitExpr(expr);
		}
		else
			throw new Error();
	}

	#foldConst(expr)
	{
		expr = this.#visitExpr(expr);
		if (!expr.isConst(false))
			this.#reportError(expr, "Expected constant value");
		return expr;
	}

	#foldConstInt(expr)
	{
		let literal;
		if ((literal = this.#foldConst(expr)) instanceof FuLiteralLong) {
			let l = literal.value;
			if (l < -2147483648 || l > 2147483647) {
				this.#reportError(expr, "Only 32-bit ranges supported");
				return 0;
			}
			return Number(l);
		}
		this.#reportError(expr, "Expected integer");
		return 0;
	}

	#checkConstInitializer(konst, type, value)
	{
		if (value == this.#poison)
			return;
		if (value.isConst(false))
			this.#coerce(value, type);
		else
			this.#reportError(konst.value, `Value for constant '${konst.name}' is not constant`);
	}

	#resolveConst(konst)
	{
		switch (konst.visitStatus) {
		case FuVisitStatus.NOT_YET:
			break;
		case FuVisitStatus.IN_PROGRESS:
			konst.value = this.#poisonError(konst, `Circular dependency in value of constant '${konst.name}'`);
			konst.visitStatus = FuVisitStatus.DONE;
			return;
		case FuVisitStatus.DONE:
			return;
		}
		konst.visitStatus = FuVisitStatus.IN_PROGRESS;
		if (!(this.#currentScope instanceof FuEnum))
			this.#resolveType(konst);
		konst.value = this.#visitExpr(konst.value);
		let coll;
		if ((coll = konst.value) instanceof FuAggregateInitializer) {
			let array;
			if ((array = konst.type) instanceof FuClassType) {
				let elementType = array.getElementType();
				let arrayStg;
				if ((arrayStg = array) instanceof FuArrayStorageType) {
					if (arrayStg.length != coll.items.length)
						this.#reportError(konst, `Declared ${arrayStg.length} elements, initialized ${coll.items.length}`);
				}
				else if (array instanceof FuReadWriteClassType)
					this.#reportError(konst, "Invalid constant type");
				else
					konst.type = Object.assign(new FuArrayStorageType(), { class: this.#host.program.system.arrayStorageClass, typeArg0: elementType, length: coll.items.length });
				coll.type = konst.type;
				for (const item of coll.items)
					this.#checkConstInitializer(konst, elementType, item);
			}
			else
				this.#reportError(konst, `Array initializer for scalar constant '${konst.name}'`);
		}
		else if (this.#currentScope instanceof FuEnum && konst.value.type instanceof FuRangeType && konst.value instanceof FuLiteral) {
		}
		else
			this.#checkConstInitializer(konst, konst.type, konst.value);
		konst.inMethod = this.#currentMethod;
		konst.visitStatus = FuVisitStatus.DONE;
	}

	#resolveConsts(container)
	{
		this.#currentScope = container;
		if (container instanceof FuClass) {
			const klass = container;
			for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
				let konst;
				if ((konst = symbol) instanceof FuConst)
					this.#resolveConst(konst);
			}
		}
		else if (container instanceof FuEnum) {
			const enu = container;
			let previous = null;
			for (let symbol = enu.first; symbol != null; symbol = symbol.next) {
				let konst;
				if ((konst = symbol) instanceof FuConst) {
					if (konst.value != null) {
						this.#resolveConst(konst);
						enu.hasExplicitValue = true;
					}
					else
						konst.value = Object.assign(new FuImplicitEnumValue(), { value: previous == null ? 0 : previous.value.intValue() + 1 });
					previous = konst;
				}
			}
		}
		else
			throw new Error();
	}

	#resolveTypes(klass)
	{
		this.#currentScope = klass;
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			if (symbol instanceof FuField) {
				const field = symbol;
				this.#resolveType(field);
				if (field.visibility != FuVisibility.PROTECTED)
					FuSema.#initUnique(field);
			}
			else if (symbol instanceof FuMethod) {
				const method = symbol;
				if (method.typeExpr == this.#host.program.system.voidType)
					method.type = this.#host.program.system.voidType;
				else
					this.#resolveType(method);
				if (method.name == "ToString" && method.callType != FuCallType.STATIC && method.parameters.count() == 1)
					method.id = FuId.CLASS_TO_STRING;
				for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
					this.#resolveType(param);
					if (param.value != null) {
						param.value = this.#foldConst(param.value);
						this.#coerce(param.value, param.type);
					}
				}
				if (method.name == "Main") {
					if (method.visibility != FuVisibility.PUBLIC || method.callType != FuCallType.STATIC)
						this.#reportError(method, "'Main' method must be 'public static'");
					if (method.type.id != FuId.VOID_TYPE && method.type.id != FuId.INT_TYPE)
						this.#reportError(method.typeExpr, "'Main' method must return 'void' or 'int'");
					switch (method.getParametersCount()) {
					case 0:
						break;
					case 1:
						let args = method.firstParameter();
						let argsType;
						if ((argsType = args.type) instanceof FuClassType && argsType.isArray() && !(argsType instanceof FuReadWriteClassType) && !argsType.nullable) {
							let argsElement = argsType.getElementType();
							if (argsElement.id == FuId.STRING_PTR_TYPE && !argsElement.nullable && args.value == null) {
								args.type = Object.assign(new FuArrayStorageType(), { id: FuId.MAIN_ARGS_TYPE, class: this.#host.program.system.arrayStorageClass, typeArg0: argsElement });
								break;
							}
						}
						this.#reportError(args, "'Main' method parameter must be 'string[]'");
						break;
					default:
						this.#reportError(method, "'Main' method must have no parameters or one 'string[]' parameter");
						break;
					}
					if (this.#host.program.main != null)
						this.#reportError(method, "Duplicate 'Main' method");
					else {
						method.id = FuId.MAIN;
						this.#host.program.main = method;
					}
				}
				for (const exception of method.throws)
					this.#resolveException(exception);
			}
		}
	}

	#resolveCode(klass)
	{
		if (klass.constructor_ != null) {
			this.#currentScope = klass.constructor_.parameters;
			this.#currentMethod = klass.constructor_;
			this.#visitStatement(klass.constructor_.body);
			this.#currentMethod = null;
		}
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let baseSymbol = klass.parent.tryLookup(symbol.name, false);
			if (baseSymbol == symbol)
				baseSymbol = null;
			if (symbol instanceof FuField) {
				const field = symbol;
				if (field.value != null) {
					field.value = this.#visitExpr(field.value);
					if (!field.isAssignableStorage()) {
						let array;
						this.#coercePermanent(field.value, (array = field.type) instanceof FuArrayStorageType ? array.getElementType() : field.type);
					}
				}
			}
			else if (symbol instanceof FuMethod) {
				const method = symbol;
				if (method.callType != FuCallType.ABSTRACT) {
					if (method.callType == FuCallType.OVERRIDE || method.callType == FuCallType.SEALED) {
						let baseMethod;
						if ((baseMethod = baseSymbol) instanceof FuMethod) {
							if (!baseMethod.isAbstractVirtualOrOverride())
								this.#reportError(method, "Base method is not abstract or virtual");
							else if (method.visibility != baseMethod.visibility)
								this.#reportError(method, "Access modifier different from the overridden method");
							else if (method.isMutator() != baseMethod.isMutator()) {
								if (method.isMutator())
									this.#reportError(method, "Mutating method cannot override a non-mutating method");
								else
									this.#reportError(method, "Non-mutating method cannot override a mutating method");
							}
							if (!method.type.equalsType(baseMethod.type))
								this.#reportError(method.typeExpr, "Base method has a different return type");
							let baseParam = baseMethod.firstParameter();
							for (let param = method.firstParameter();; param = param.nextVar()) {
								if (param == null) {
									if (baseParam != null)
										this.#reportError(method, "Fewer parameters than the overridden method");
									break;
								}
								if (baseParam == null) {
									this.#reportError(param, "More parameters than the overridden method");
									break;
								}
								if (!param.type.equalsType(baseParam.type)) {
									this.#reportError(param.typeExpr, "Base method has a different parameter type");
									break;
								}
								baseParam = baseParam.nextVar();
							}
							baseMethod.calls.add(method);
						}
						else
							this.#reportError(method, "No method to override");
						baseSymbol = null;
					}
					this.#currentScope = method.parameters;
					this.#currentMethod = method;
					this.#visitStatement(method.body);
					if (method.type.id != FuId.VOID_TYPE && method.body.completesNormally())
						this.#reportError(method, "Method can complete without a return value");
					this.#currentMethod = null;
				}
			}
			let baseMember;
			if ((baseMember = baseSymbol) instanceof FuMember && baseMember.visibility != FuVisibility.PRIVATE) {
				if (symbol instanceof FuMethod && baseSymbol instanceof FuMethod)
					this.#reportError(symbol, `Method defined in base class '${baseSymbol.parent.name}'. Did you mean 'override'?`);
				else
					this.#reportError(symbol, `Duplicate definition of '${symbol.name}' in base class '${baseSymbol.parent.name}'`);
			}
		}
	}

	static #markMethodLive(method)
	{
		if (method.isLive)
			return;
		method.isLive = true;
		for (const called of method.calls)
			FuSema.#markMethodLive(called);
	}

	static #markClassLive(klass)
	{
		if (klass.isPublic) {
			for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
				let method;
				if ((method = symbol) instanceof FuMethod && (method.visibility == FuVisibility.PUBLIC || method.visibility == FuVisibility.PROTECTED))
					FuSema.#markMethodLive(method);
			}
		}
		if (klass.constructor_ != null)
			FuSema.#markMethodLive(klass.constructor_);
	}

	process()
	{
		let program = this.#host.program;
		for (let type = program.first; type != null; type = type.next) {
			let klass;
			if ((klass = type) instanceof FuClass)
				this.#resolveBase(klass);
		}
		for (const klass of program.classes)
			this.#checkBaseCycle(klass);
		for (let type = program.first; type != null; type = type.next) {
			let container = type;
			this.#resolveConsts(container);
		}
		for (const klass of program.classes)
			this.#resolveTypes(klass);
		for (const klass of program.classes)
			this.#resolveCode(klass);
		for (const klass of program.classes)
			FuSema.#markClassLive(klass);
	}
}

export class GenBase extends FuVisitor
{
	#host;
	#writer;
	#stringWriter = new StringWriter();
	indent = 0;
	atLineStart = true;
	#atChildStart = false;
	#inChildBlock = false;
	inHeaderFile = false;
	#includes = {};
	currentMethod = null;
	writtenTypes = new Set();
	switchesWithGoto = [];
	currentTemporaries = [];

	setHost(host)
	{
		this.#host = host;
	}

	#reportError(statement, message)
	{
		this.#host.reportStatementError(statement, message);
	}

	notSupported(statement, feature)
	{
		this.#reportError(statement, `${feature} not supported when targeting ${this.getTargetName()}`);
	}

	notYet(statement, feature)
	{
		this.#reportError(statement, `${feature} not supported yet when targeting ${this.getTargetName()}`);
	}

	startLine()
	{
		if (this.atLineStart) {
			if (this.#atChildStart) {
				this.#atChildStart = false;
				this.#writer.write(String.fromCharCode(10));
				this.indent++;
			}
			for (let i = 0; i < this.indent; i++)
				this.#writer.write(String.fromCharCode(9));
			this.atLineStart = false;
		}
	}

	writeChar(c)
	{
		this.startLine();
		this.#writer.write(String.fromCodePoint(c));
	}

	write(s)
	{
		this.startLine();
		this.#writer.write(s);
	}

	visitLiteralNull()
	{
		this.write("null");
	}

	visitLiteralFalse()
	{
		this.write("false");
	}

	visitLiteralTrue()
	{
		this.write("true");
	}

	visitLiteralLong(i, parent)
	{
		this.#writer.write(String(i));
	}

	visitLiteralHex(i)
	{
		this.#writer.write(`0x${i.toString(16)}`);
	}

	getLiteralChars()
	{
		return 0;
	}

	visitLiteralChar(c)
	{
		if (c < this.getLiteralChars()) {
			this.writeChar(39);
			switch (c) {
			case 10:
				this.write("\\n");
				break;
			case 13:
				this.write("\\r");
				break;
			case 9:
				this.write("\\t");
				break;
			case 39:
				this.write("\\'");
				break;
			case 92:
				this.write("\\\\");
				break;
			default:
				this.writeChar(c);
				break;
			}
			this.writeChar(39);
		}
		else
			this.#writer.write(String(c));
	}

	visitLiteralDouble(value)
	{
		let s = `${value}`;
		this.write(s);
		for (const c of s) {
			switch (c.codePointAt(0)) {
			case 45:
			case 48:
			case 49:
			case 50:
			case 51:
			case 52:
			case 53:
			case 54:
			case 55:
			case 56:
			case 57:
				break;
			default:
				return;
			}
		}
		this.write(".0");
	}

	visitLiteralString(value)
	{
		this.writeChar(34);
		this.write(value);
		this.writeChar(34);
	}

	#writeLowercaseChar(c)
	{
		if (c >= 65 && c <= 90)
			c += 0x20;
		this.#writer.write(String.fromCharCode(c));
	}

	#writeUppercaseChar(c)
	{
		if (c >= 97 && c <= 122)
			c -= 0x20;
		this.#writer.write(String.fromCharCode(c));
	}

	writeLowercase(s)
	{
		this.startLine();
		for (const c of s)
			this.#writeLowercaseChar(c.codePointAt(0));
	}

	writeCamelCase(s)
	{
		this.startLine();
		this.#writeLowercaseChar(s.charCodeAt(0));
		this.#writer.write(s.substring(1));
	}

	writePascalCase(s)
	{
		this.startLine();
		this.#writeUppercaseChar(s.charCodeAt(0));
		this.#writer.write(s.substring(1));
	}

	writeUppercaseWithUnderscores(s)
	{
		this.startLine();
		let first = true;
		for (const c of s) {
			if (!first && c.codePointAt(0) >= 65 && c.codePointAt(0) <= 90) {
				this.#writer.write(String.fromCharCode(95));
				this.#writer.write(String.fromCharCode(c.codePointAt(0)));
			}
			else
				this.#writeUppercaseChar(c.codePointAt(0));
			first = false;
		}
	}

	writeLowercaseWithUnderscores(s)
	{
		this.startLine();
		let first = true;
		for (const c of s) {
			if (c.codePointAt(0) >= 65 && c.codePointAt(0) <= 90) {
				if (!first)
					this.#writer.write(String.fromCharCode(95));
				this.#writeLowercaseChar(c.codePointAt(0));
			}
			else
				this.#writer.write(String.fromCharCode(c.codePointAt(0)));
			first = false;
		}
	}

	writeNewLine()
	{
		this.#writer.write(String.fromCharCode(10));
		this.atLineStart = true;
	}

	writeCharLine(c)
	{
		this.writeChar(c);
		this.writeNewLine();
	}

	writeLine(s)
	{
		this.write(s);
		this.writeNewLine();
	}

	writeUppercaseConstName(konst)
	{
		if (konst.inMethod != null) {
			this.writeUppercaseWithUnderscores(konst.inMethod.name);
			this.writeChar(95);
		}
		this.writeUppercaseWithUnderscores(konst.name);
		if (konst.inMethodIndex > 0) {
			this.writeChar(95);
			this.visitLiteralLong(BigInt(konst.inMethodIndex), FuPriority.PRIMARY);
		}
	}

	writeBanner()
	{
		this.writeLine("// Generated automatically with \"fut\". Do not edit.");
	}

	createFile(directory, filename)
	{
		this.#writer = this.#host.createFile(directory, filename);
		this.writeBanner();
	}

	closeFile()
	{
		this.#host.closeFile();
	}

	openStringWriter()
	{
		this.#writer = this.#stringWriter;
	}

	closeStringWriter()
	{
		this.#writer.write(this.#stringWriter.toString());
		this.#stringWriter.clear();
	}

	include(name)
	{
		if (!this.#includes.hasOwnProperty(name))
			this.#includes[name] = this.inHeaderFile;
	}

	writeIncludes(prefix, suffix)
	{
		for (const [name, inHeaderFile] of Object.entries(this.#includes).sort((a, b) => a[0].localeCompare(b[0]))) {
			if (inHeaderFile == this.inHeaderFile) {
				this.write(prefix);
				this.write(name);
				this.writeLine(suffix);
			}
		}
		if (!this.inHeaderFile)
			for (const key in this.#includes)
				delete this.#includes[key];
	}

	startDocLine()
	{
		this.write(" * ");
	}

	writeXmlDoc(text, multiline)
	{
		let last = 0;
		for (const c of text) {
			switch (c.codePointAt(0)) {
			case 38:
				this.write("&amp;");
				break;
			case 60:
				this.write("&lt;");
				break;
			case 62:
				this.write("&gt;");
				break;
			case 42:
				if (multiline && last == 47)
					this.write("&#42;");
				else
					this.writeChar(c.codePointAt(0));
				break;
			case 47:
				if (multiline && last == 42)
					this.write("&#47;");
				else
					this.writeChar(c.codePointAt(0));
				break;
			default:
				this.writeChar(c.codePointAt(0));
				break;
			}
			last = c.codePointAt(0);
		}
	}

	writeDocCode(s)
	{
		this.writeXmlDoc(s, true);
	}

	writeDocPara(para, many)
	{
		if (many) {
			this.writeNewLine();
			this.write(" * <p>");
		}
		for (const inline of para.children) {
			if (inline instanceof FuDocText) {
				const text = inline;
				this.writeXmlDoc(text.text, true);
			}
			else if (inline instanceof FuDocCode) {
				const code = inline;
				this.write("<code>");
				this.writeDocCode(code.text);
				this.write("</code>");
			}
			else if (inline instanceof FuDocLine) {
				this.writeNewLine();
				this.startDocLine();
			}
			else
				throw new Error();
		}
	}

	writeDocList(list)
	{
		this.writeNewLine();
		this.writeLine(" * <ul>");
		for (const item of list.items) {
			this.write(" * <li>");
			this.writeDocPara(item, false);
			this.writeLine("</li>");
		}
		this.write(" * </ul>");
	}

	writeDocBlock(block, many)
	{
		if (block instanceof FuDocPara) {
			const para = block;
			this.writeDocPara(para, many);
		}
		else if (block instanceof FuDocList) {
			const list = block;
			this.writeDocList(list);
		}
		else
			throw new Error();
	}

	writeContent(doc)
	{
		this.startDocLine();
		this.writeDocPara(doc.summary, false);
		this.writeNewLine();
		if (doc.details.length > 0) {
			this.startDocLine();
			if (doc.details.length == 1)
				this.writeDocBlock(doc.details[0], false);
			else {
				for (const block of doc.details)
					this.writeDocBlock(block, true);
			}
			this.writeNewLine();
		}
	}

	writeDoc(doc)
	{
		if (doc != null) {
			this.writeLine("/**");
			this.writeContent(doc);
			this.writeLine(" */");
		}
	}

	writeSelfDoc(method)
	{
	}

	writeParameterDoc(param, first)
	{
		this.write(" * @param ");
		this.writeName(param);
		this.writeChar(32);
		this.writeDocPara(param.documentation.summary, false);
		this.writeNewLine();
	}

	writeReturnDoc(method)
	{
	}

	writeThrowsDoc(decl)
	{
		this.write(" * @throws ");
		this.writeExceptionClass(decl.symbol);
		this.writeChar(32);
		this.writeDocPara(decl.documentation.summary, false);
		this.writeNewLine();
	}

	writeParametersAndThrowsDoc(method)
	{
		let first = true;
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			if (param.documentation != null) {
				this.writeParameterDoc(param, first);
				first = false;
			}
		}
		this.writeReturnDoc(method);
		for (const decl of method.throws) {
			if (decl.documentation != null)
				this.writeThrowsDoc(decl);
		}
	}

	writeMethodDoc(method)
	{
		if (method.documentation == null)
			return;
		this.writeLine("/**");
		this.writeContent(method.documentation);
		this.writeSelfDoc(method);
		this.writeParametersAndThrowsDoc(method);
		this.writeLine(" */");
	}

	writeTopLevelNatives(program)
	{
		for (const content of program.topLevelNatives)
			this.write(content);
	}

	openBlock()
	{
		this.writeCharLine(123);
		this.indent++;
	}

	closeBlock()
	{
		this.indent--;
		this.writeCharLine(125);
	}

	endStatement()
	{
		this.writeCharLine(59);
	}

	writeComma(i)
	{
		if (i > 0) {
			if ((i & 15) == 0) {
				this.writeCharLine(44);
				this.writeChar(9);
			}
			else
				this.write(", ");
		}
	}

	writeBytes(content)
	{
		let i = 0;
		for (const b of content) {
			this.writeComma(i++);
			this.visitLiteralLong(BigInt(b), FuPriority.ARGUMENT);
		}
	}

	getTypeId(type, promote)
	{
		return promote && type instanceof FuRangeType ? FuId.INT_TYPE : type.id;
	}

	writeLocalName(symbol, parent)
	{
		if (symbol instanceof FuField)
			this.write("this.");
		this.writeName(symbol);
	}

	writeDoubling(s, doubled)
	{
		for (const c of s) {
			if (c.codePointAt(0) == doubled)
				this.writeChar(c.codePointAt(0));
			this.writeChar(c.codePointAt(0));
		}
	}

	writeDoublingBraces(s)
	{
		for (const c of s) {
			if (c.codePointAt(0) == 123 || c.codePointAt(0) == 125)
				this.writeChar(c.codePointAt(0));
			this.writeChar(c.codePointAt(0));
		}
	}

	writePrintfWidth(part)
	{
		if (part.widthExpr != null)
			this.visitLiteralLong(BigInt(part.width), FuPriority.PRIMARY);
		if (part.precision >= 0) {
			this.writeChar(46);
			this.visitLiteralLong(BigInt(part.precision), FuPriority.PRIMARY);
		}
	}

	static #getPrintfFormat(type, format)
	{
		if (type instanceof FuIntegerType) {
			switch (format) {
			case 88:
			case 120:
				return format;
			case 85:
			case 117:
				return 99;
			default:
				return 100;
			}
		}
		else if (type instanceof FuNumericType) {
			switch (format) {
			case 69:
			case 101:
			case 102:
			case 71:
				return format;
			case 70:
				return 102;
			default:
				return 103;
			}
		}
		else if (type instanceof FuClassType)
			return 115;
		else
			throw new Error();
	}

	writePrintfPartFormat(part)
	{
		this.writePrintfWidth(part);
		this.writeChar(GenBase.#getPrintfFormat(part.argument.type, part.format));
	}

	writePrintfFormat(expr)
	{
		for (const part of expr.parts) {
			this.writeDoubling(part.prefix, 37);
			this.writeChar(37);
			this.writePrintfPartFormat(part);
		}
		this.writeDoubling(expr.suffix, 37);
	}

	writePyFormat(part)
	{
		if (part.widthExpr != null || part.precision >= 0 || (part.format != 32 && part.format != 68))
			this.writeChar(58);
		if (part.widthExpr != null) {
			if (part.width >= 0) {
				if (!(part.argument.type instanceof FuNumericType))
					this.writeChar(62);
				this.visitLiteralLong(BigInt(part.width), FuPriority.PRIMARY);
			}
			else {
				this.writeChar(60);
				this.visitLiteralLong(BigInt(-part.width), FuPriority.PRIMARY);
			}
		}
		if (part.precision >= 0) {
			this.writeChar(part.argument.type instanceof FuIntegerType ? 48 : 46);
			this.visitLiteralLong(BigInt(part.precision), FuPriority.PRIMARY);
		}
		switch (part.format) {
		case 32:
		case 68:
			break;
		case 85:
		case 117:
			this.writeChar(99);
			break;
		default:
			this.writeChar(part.format);
			break;
		}
		this.writeChar(125);
	}

	writeInterpolatedStringArg(part)
	{
		part.argument.accept(this, FuPriority.ARGUMENT);
	}

	writeInterpolatedStringArgs(expr)
	{
		for (const part of expr.parts) {
			this.write(", ");
			this.writeInterpolatedStringArg(part);
		}
	}

	writePrintf(expr, newLine)
	{
		this.writeChar(34);
		this.writePrintfFormat(expr);
		if (newLine)
			this.write("\\n");
		this.writeChar(34);
		this.writeInterpolatedStringArgs(expr);
		this.writeChar(41);
	}

	writePostfix(obj, s)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.write(s);
	}

	writeCall(function_, arg0, arg1 = null, arg2 = null)
	{
		this.write(function_);
		this.writeChar(40);
		arg0.accept(this, FuPriority.ARGUMENT);
		if (arg1 != null) {
			this.write(", ");
			arg1.accept(this, FuPriority.ARGUMENT);
			if (arg2 != null) {
				this.write(", ");
				arg2.accept(this, FuPriority.ARGUMENT);
			}
		}
		this.writeChar(41);
	}

	writeMemberOp(left, symbol)
	{
		this.writeChar(46);
	}

	writeMethodCall(obj, method, arg0, arg1 = null)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeMemberOp(obj, null);
		this.writeCall(method, arg0, arg1);
	}

	writeInParentheses(args)
	{
		this.writeChar(40);
		let first = true;
		for (const arg of args) {
			if (!first)
				this.write(", ");
			arg.accept(this, FuPriority.ARGUMENT);
			first = false;
		}
		this.writeChar(41);
	}

	writeSelectValues(type, expr)
	{
		this.writeCoerced(type, expr.onTrue, FuPriority.SELECT);
		this.write(" : ");
		this.writeCoerced(type, expr.onFalse, FuPriority.SELECT);
	}

	writeCoercedSelect(type, expr, parent)
	{
		if (parent > FuPriority.SELECT)
			this.writeChar(40);
		expr.cond.accept(this, FuPriority.SELECT_COND);
		this.write(" ? ");
		this.writeSelectValues(type, expr);
		if (parent > FuPriority.SELECT)
			this.writeChar(41);
	}

	writeCoercedInternal(type, expr, parent)
	{
		expr.accept(this, parent);
	}

	writeCoerced(type, expr, parent)
	{
		let select;
		if ((select = expr) instanceof FuSelectExpr)
			this.writeCoercedSelect(type, select, parent);
		else
			this.writeCoercedInternal(type, expr, parent);
	}

	writeCoercedExpr(type, expr)
	{
		this.writeCoerced(type, expr, FuPriority.ARGUMENT);
	}

	writeStronglyCoerced(type, expr)
	{
		this.writeCoerced(type, expr, FuPriority.ARGUMENT);
	}

	writeCoercedLiteral(type, expr)
	{
		expr.accept(this, FuPriority.ARGUMENT);
	}

	writeCoercedLiterals(type, exprs)
	{
		for (let i = 0; i < exprs.length; i++) {
			this.writeComma(i);
			this.writeCoercedLiteral(type, exprs[i]);
		}
	}

	writeCoercedArgs(method, args)
	{
		let param = method.firstParameter();
		let first = true;
		for (const arg of args) {
			if (!first)
				this.write(", ");
			first = false;
			this.writeStronglyCoerced(param.type, arg);
			param = param.nextVar();
		}
	}

	writeCoercedArgsInParentheses(method, args)
	{
		this.writeChar(40);
		this.writeCoercedArgs(method, args);
		this.writeChar(41);
	}

	writeNewArrayStorage(array)
	{
		this.writeNewArray(array.getElementType(), array.lengthExpr, FuPriority.ARGUMENT);
	}

	writeNewStorage(type)
	{
		if (type instanceof FuArrayStorageType) {
			const array = type;
			this.writeNewArrayStorage(array);
		}
		else if (type instanceof FuStorageType) {
			const storage = type;
			this.writeNew(storage, FuPriority.ARGUMENT);
		}
		else
			throw new Error();
	}

	writeArrayStorageInit(array, value)
	{
		this.write(" = ");
		this.writeNewArrayStorage(array);
	}

	writeNewWithFields(type, init)
	{
		this.writeNew(type, FuPriority.ARGUMENT);
	}

	writeStorageInit(def)
	{
		this.write(" = ");
		let init;
		if ((init = def.value) instanceof FuAggregateInitializer) {
			let klass = def.type;
			this.writeNewWithFields(klass, init);
		}
		else
			this.writeNewStorage(def.type);
	}

	writeVarInit(def)
	{
		let array;
		if ((array = def.type) instanceof FuArrayStorageType)
			this.writeArrayStorageInit(array, def.value);
		else if (def.type.isFinal() && def.value instanceof FuLiteralNull) {
		}
		else if (def.value != null && !(def.value instanceof FuAggregateInitializer)) {
			this.write(" = ");
			this.writeCoercedExpr(def.type, def.value);
		}
		else if (def.type.isFinal() && !(def.parent instanceof FuParameters))
			this.writeStorageInit(def);
	}

	writeVar(def)
	{
		this.writeTypeAndName(def);
		this.writeVarInit(def);
	}

	visitVar(expr)
	{
		this.writeVar(expr);
	}

	writeObjectLiteral(init, separator)
	{
		let prefix = " { ";
		for (const item of init.items) {
			this.write(prefix);
			let assign = item;
			let field = assign.left;
			this.writeName(field.symbol);
			this.write(separator);
			this.writeCoerced(assign.left.type, assign.right, FuPriority.ARGUMENT);
			prefix = ", ";
		}
		this.write(" }");
	}

	static #getAggregateInitializer(def)
	{
		let expr = def.value;
		let unary;
		if ((unary = expr) instanceof FuPrefixExpr)
			expr = unary.inner;
		let init;
		return (init = expr) instanceof FuAggregateInitializer ? init : null;
	}

	#writeAggregateInitField(obj, item)
	{
		let assign = item;
		let field = assign.left;
		this.writeMemberOp(obj, field);
		this.writeName(field.symbol);
		this.write(" = ");
		this.writeCoerced(field.type, assign.right, FuPriority.ARGUMENT);
		this.endStatement();
	}

	writeInitCode(def)
	{
		let init = GenBase.#getAggregateInitializer(def);
		if (init != null) {
			for (const item of init.items) {
				this.writeLocalName(def, FuPriority.PRIMARY);
				this.#writeAggregateInitField(def, item);
			}
		}
	}

	defineIsVar(binary)
	{
		let def;
		if ((def = binary.right) instanceof FuVar) {
			this.ensureChildBlock();
			this.writeVar(def);
			this.endStatement();
		}
	}

	writeArrayElement(def, nesting)
	{
		this.writeLocalName(def, FuPriority.PRIMARY);
		for (let i = 0; i < nesting; i++) {
			this.write("[_i");
			this.visitLiteralLong(BigInt(i), FuPriority.PRIMARY);
			this.writeChar(93);
		}
	}

	openLoop(intString, nesting, count)
	{
		this.write("for (");
		this.write(intString);
		this.write(" _i");
		this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
		this.write(" = 0; _i");
		this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
		this.write(" < ");
		this.visitLiteralLong(BigInt(count), FuPriority.REL);
		this.write("; _i");
		this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
		this.write("++) ");
		this.openBlock();
	}

	writeTemporaryName(id)
	{
		this.write("futemp");
		this.visitLiteralLong(BigInt(id), FuPriority.PRIMARY);
	}

	tryWriteTemporary(expr)
	{
		let id = this.currentTemporaries.indexOf(expr);
		if (id < 0)
			return false;
		this.writeTemporaryName(id);
		return true;
	}

	writeResourceName(name)
	{
		for (const c of name)
			this.writeChar(FuLexer.isLetterOrDigit(c.codePointAt(0)) ? c.codePointAt(0) : 95);
	}

	visitPrefixExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.INCREMENT:
			this.write("++");
			break;
		case FuToken.DECREMENT:
			this.write("--");
			break;
		case FuToken.MINUS:
			this.writeChar(45);
			let inner;
			if ((inner = expr.inner) instanceof FuPrefixExpr && (inner.op == FuToken.MINUS || inner.op == FuToken.DECREMENT))
				this.writeChar(32);
			break;
		case FuToken.TILDE:
			this.writeChar(126);
			break;
		case FuToken.EXCLAMATION_MARK:
			this.writeChar(33);
			break;
		case FuToken.NEW:
			let dynamic = expr.type;
			if (this.tryWriteTemporary(expr))
				return;
			if (dynamic.class.id == FuId.ARRAY_PTR_CLASS)
				this.writeNewArray(dynamic.getElementType(), expr.inner, parent);
			else {
				let init;
				if ((init = expr.inner) instanceof FuAggregateInitializer)
					this.writeNewWithFields(dynamic, init);
				else
					this.writeNew(dynamic, parent);
			}
			return;
		case FuToken.RESOURCE:
			let name = expr.inner;
			let array = expr.type;
			this.writeResource(name.value, array.length);
			return;
		default:
			throw new Error();
		}
		expr.inner.accept(this, FuPriority.PRIMARY);
	}

	visitPostfixExpr(expr, parent)
	{
		expr.inner.accept(this, FuPriority.PRIMARY);
		switch (expr.op) {
		case FuToken.INCREMENT:
			this.write("++");
			break;
		case FuToken.DECREMENT:
			this.write("--");
			break;
		default:
			throw new Error();
		}
	}

	isWholeArray(array, offset, length)
	{
		let arrayStorage;
		let literalLength;
		return (arrayStorage = array.type) instanceof FuArrayStorageType && offset.isLiteralZero() && (literalLength = length) instanceof FuLiteralLong && arrayStorage.length == literalLength.value;
	}

	startAdd(expr)
	{
		if (!expr.isLiteralZero()) {
			expr.accept(this, FuPriority.ADD);
			this.write(" + ");
		}
	}

	writeAdd(left, right)
	{
		let leftLiteral;
		if ((leftLiteral = left) instanceof FuLiteralLong) {
			let leftValue = leftLiteral.value;
			if (leftValue == 0) {
				right.accept(this, FuPriority.ARGUMENT);
				return;
			}
			let rightLiteral;
			if ((rightLiteral = right) instanceof FuLiteralLong) {
				this.visitLiteralLong(leftValue + rightLiteral.value, FuPriority.ARGUMENT);
				return;
			}
		}
		else if (right.isLiteralZero()) {
			left.accept(this, FuPriority.ARGUMENT);
			return;
		}
		left.accept(this, FuPriority.ADD);
		this.write(" + ");
		right.accept(this, FuPriority.ADD);
	}

	writeStartEnd(startIndex, length)
	{
		startIndex.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		this.writeAdd(startIndex, length);
	}

	static needAddParentheses(parent)
	{
		switch (parent) {
		case FuPriority.OR:
		case FuPriority.XOR:
		case FuPriority.AND:
		case FuPriority.SHIFT:
			return true;
		default:
			return parent > FuPriority.ADD;
		}
	}

	writeBinaryOperand(expr, parent, binary)
	{
		expr.accept(this, parent);
	}

	writeBinaryExpr(expr, parentheses, left, op, right)
	{
		if (parentheses)
			this.writeChar(40);
		this.writeBinaryOperand(expr.left, left, expr);
		this.write(op);
		this.writeBinaryOperand(expr.right, right, expr);
		if (parentheses)
			this.writeChar(41);
	}

	writeBinaryExpr2(expr, parent, child, op)
	{
		this.writeBinaryExpr(expr, parent > child, child, op, child);
	}

	static getEqOp(not)
	{
		return not ? " != " : " == ";
	}

	writeEqualOperand(expr, other)
	{
		expr.accept(this, FuPriority.EQUALITY);
	}

	writeEqualExpr(left, right, parent, op)
	{
		if (parent > FuPriority.COND_AND)
			this.writeChar(40);
		if (left == null)
			this.write("fuSwitchValue");
		else
			this.writeEqualOperand(left, right);
		this.write(op);
		this.writeEqualOperand(right, left);
		if (parent > FuPriority.COND_AND)
			this.writeChar(41);
	}

	writeEqual(left, right, parent, not)
	{
		this.writeEqualExpr(left, right, parent, GenBase.getEqOp(not));
	}

	writeRel(expr, parent, op)
	{
		this.writeBinaryExpr(expr, parent > FuPriority.COND_AND, FuPriority.REL, op, FuPriority.REL);
	}

	writeAnd(expr, parent)
	{
		this.writeBinaryExpr(expr, parent > FuPriority.COND_AND && parent != FuPriority.AND, FuPriority.AND, " & ", FuPriority.AND);
	}

	writeAssignRight(expr)
	{
		this.writeCoerced(expr.left.type, expr.right, FuPriority.ARGUMENT);
	}

	writeAssign(expr, parent)
	{
		if (parent > FuPriority.ASSIGN)
			this.writeChar(40);
		expr.left.accept(this, FuPriority.ASSIGN);
		this.write(" = ");
		this.writeAssignRight(expr);
		if (parent > FuPriority.ASSIGN)
			this.writeChar(41);
	}

	writeOpAssignRight(expr)
	{
		expr.right.accept(this, FuPriority.ARGUMENT);
	}

	writeIndexingInfix(collection)
	{
	}

	writeIndexing(collection, index)
	{
		collection.accept(this, FuPriority.PRIMARY);
		this.writeIndexingInfix(collection);
		this.writeChar(91);
		index.accept(this, FuPriority.ARGUMENT);
		this.writeChar(93);
	}

	writeIndexingExpr(expr, parent)
	{
		this.writeIndexing(expr.left, expr.right);
	}

	getIsOperator()
	{
		return " is ";
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.PLUS:
			this.writeBinaryExpr(expr, GenBase.needAddParentheses(parent), FuPriority.ADD, " + ", FuPriority.ADD);
			break;
		case FuToken.MINUS:
			this.writeBinaryExpr(expr, GenBase.needAddParentheses(parent), FuPriority.ADD, " - ", FuPriority.MUL);
			break;
		case FuToken.ASTERISK:
			this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.MUL, " * ", FuPriority.PRIMARY);
			break;
		case FuToken.SLASH:
			this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.MUL, " / ", FuPriority.PRIMARY);
			break;
		case FuToken.MOD:
			this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.MUL, " % ", FuPriority.PRIMARY);
			break;
		case FuToken.SHIFT_LEFT:
			this.writeBinaryExpr(expr, parent > FuPriority.SHIFT, FuPriority.SHIFT, " << ", FuPriority.MUL);
			break;
		case FuToken.SHIFT_RIGHT:
			this.writeBinaryExpr(expr, parent > FuPriority.SHIFT, FuPriority.SHIFT, " >> ", FuPriority.MUL);
			break;
		case FuToken.EQUAL:
			this.writeEqual(expr.left, expr.right, parent, false);
			break;
		case FuToken.NOT_EQUAL:
			this.writeEqual(expr.left, expr.right, parent, true);
			break;
		case FuToken.LESS:
			this.writeRel(expr, parent, " < ");
			break;
		case FuToken.LESS_OR_EQUAL:
			this.writeRel(expr, parent, " <= ");
			break;
		case FuToken.GREATER:
			this.writeRel(expr, parent, " > ");
			break;
		case FuToken.GREATER_OR_EQUAL:
			this.writeRel(expr, parent, " >= ");
			break;
		case FuToken.AND:
			this.writeAnd(expr, parent);
			break;
		case FuToken.OR:
			this.writeBinaryExpr2(expr, parent, FuPriority.OR, " | ");
			break;
		case FuToken.XOR:
			this.writeBinaryExpr(expr, parent > FuPriority.XOR || parent == FuPriority.OR, FuPriority.XOR, " ^ ", FuPriority.XOR);
			break;
		case FuToken.COND_AND:
			this.writeBinaryExpr(expr, parent > FuPriority.COND_AND || parent == FuPriority.COND_OR, FuPriority.COND_AND, " && ", FuPriority.COND_AND);
			break;
		case FuToken.COND_OR:
			this.writeBinaryExpr2(expr, parent, FuPriority.COND_OR, " || ");
			break;
		case FuToken.ASSIGN:
			this.writeAssign(expr, parent);
			break;
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			if (parent > FuPriority.ASSIGN)
				this.writeChar(40);
			expr.left.accept(this, FuPriority.ASSIGN);
			this.writeChar(32);
			this.write(expr.getOpString());
			this.writeChar(32);
			this.writeOpAssignRight(expr);
			if (parent > FuPriority.ASSIGN)
				this.writeChar(41);
			break;
		case FuToken.LEFT_BRACKET:
			if (expr.left.type instanceof FuStringType)
				this.writeCharAt(expr);
			else
				this.writeIndexingExpr(expr, parent);
			break;
		case FuToken.IS:
			if (parent > FuPriority.REL)
				this.writeChar(40);
			expr.left.accept(this, FuPriority.REL);
			this.write(this.getIsOperator());
			if (expr.right instanceof FuSymbolReference) {
				const symbol = expr.right;
				this.writeName(symbol.symbol);
			}
			else if (expr.right instanceof FuVar) {
				const def = expr.right;
				this.writeTypeAndName(def);
			}
			else
				throw new Error();
			if (parent > FuPriority.REL)
				this.writeChar(41);
			break;
		default:
			throw new Error();
		}
	}

	writeArrayLength(expr, parent)
	{
		this.writePostfix(expr, ".length");
	}

	static isReferenceTo(expr, id)
	{
		let symbol;
		return (symbol = expr) instanceof FuSymbolReference && symbol.symbol.id == id;
	}

	static isConsoleStream(expr)
	{
		let symbol;
		return (symbol = expr) instanceof FuSymbolReference && (symbol.symbol.id == FuId.CONSOLE_ERROR || symbol.symbol.id == FuId.CONSOLE_OUT);
	}

	writeJavaMatchProperty(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.MATCH_START:
			this.writePostfix(expr.left, ".start()");
			return true;
		case FuId.MATCH_END:
			this.writePostfix(expr.left, ".end()");
			return true;
		case FuId.MATCH_LENGTH:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.writePostfix(expr.left, ".end() - ");
			this.writePostfix(expr.left, ".start()");
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			return true;
		case FuId.MATCH_VALUE:
			this.writePostfix(expr.left, ".group()");
			return true;
		default:
			return false;
		}
	}

	visitSymbolReference(expr, parent)
	{
		if (expr.left == null)
			this.writeLocalName(expr.symbol, parent);
		else if (expr.symbol.id == FuId.STRING_LENGTH)
			this.writeStringLength(expr.left);
		else if (expr.symbol.id == FuId.ARRAY_LENGTH)
			this.writeArrayLength(expr.left, parent);
		else {
			expr.left.accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(expr.left, expr);
			this.writeName(expr.symbol);
		}
	}

	writeNotPromoted(type, expr)
	{
		expr.accept(this, FuPriority.ARGUMENT);
	}

	writeEnumAsInt(expr, parent)
	{
		expr.accept(this, parent);
	}

	writeEnumHasFlag(obj, args, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		let i = args[0].intValue();
		if ((i & (i - 1)) == 0 && i != 0) {
			this.writeChar(40);
			this.writeEnumAsInt(obj, FuPriority.AND);
			this.write(" & ");
			this.writeEnumAsInt(args[0], FuPriority.AND);
			this.write(") != 0");
		}
		else {
			this.write("(~");
			this.writeEnumAsInt(obj, FuPriority.PRIMARY);
			this.write(" & ");
			this.writeEnumAsInt(args[0], FuPriority.AND);
			this.write(") == 0");
		}
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeTryParseRadix(args)
	{
		this.write(", ");
		if (args.length == 2)
			args[1].accept(this, FuPriority.ARGUMENT);
		else
			this.write("10");
	}

	writeListAdd(obj, method, args)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(46);
		this.write(method);
		this.writeChar(40);
		let elementType = obj.type.asClassType().getElementType();
		if (args.length == 0)
			this.writeNewStorage(elementType);
		else
			this.writeNotPromoted(elementType, args[0]);
		this.writeChar(41);
	}

	writeListInsert(obj, method, args, separator = ", ")
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(46);
		this.write(method);
		this.writeChar(40);
		args[0].accept(this, FuPriority.ARGUMENT);
		this.write(separator);
		let elementType = obj.type.asClassType().getElementType();
		if (args.length == 1)
			this.writeNewStorage(elementType);
		else
			this.writeNotPromoted(elementType, args[1]);
		this.writeChar(41);
	}

	writeDictionaryAdd(obj, args)
	{
		this.writeIndexing(obj, args[0]);
		this.write(" = ");
		this.writeNewStorage(obj.type.asClassType().getValueType());
	}

	writeContains(haystack, needle, parent)
	{
		if (parent > FuPriority.AND)
			this.writeChar(40);
		needle.accept(this, FuPriority.REL);
		this.write(" in ");
		haystack.accept(this, FuPriority.PRIMARY);
		if (parent > FuPriority.AND)
			this.writeChar(41);
	}

	writeClampAsMinMax(args)
	{
		args[0].accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		args[1].accept(this, FuPriority.ARGUMENT);
		this.write("), ");
		args[2].accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	writeRegexLiteral(s)
	{
		this.writeChar(47);
		let escaped = false;
		for (const c of s) {
			switch (c.codePointAt(0)) {
			case 92:
				if (!escaped) {
					escaped = true;
					continue;
				}
				escaped = false;
				break;
			case 34:
			case 39:
				escaped = false;
				break;
			case 47:
				escaped = true;
				break;
			default:
				break;
			}
			if (escaped) {
				this.writeChar(92);
				escaped = false;
			}
			this.writeChar(c.codePointAt(0));
		}
		this.writeChar(47);
	}

	getRegexOptions(args)
	{
		let expr = args.at(-1);
		if (expr.type instanceof FuEnum) {
			if (expr.isConst(false))
				return expr.intValue();
			this.notSupported(expr, "Non-constant RegexOptions");
		}
		return RegexOptions.NONE;
	}

	writeRegexOptions(args, prefix, separator, suffix, i, m, s)
	{
		let options = this.getRegexOptions(args);
		if (options == RegexOptions.NONE)
			return false;
		this.write(prefix);
		if ((options & RegexOptions.IGNORE_CASE) != 0)
			this.write(i);
		if ((options & RegexOptions.MULTILINE) != 0) {
			if ((options & RegexOptions.IGNORE_CASE) != 0)
				this.write(separator);
			this.write(m);
		}
		if ((options & RegexOptions.SINGLELINE) != 0) {
			if (options != RegexOptions.SINGLELINE)
				this.write(separator);
			this.write(s);
		}
		this.write(suffix);
		return true;
	}

	visitCallExpr(expr, parent)
	{
		let method = expr.method.symbol;
		this.writeCallExpr(expr.type, expr.method.left, method, expr.arguments_, parent);
	}

	visitSelectExpr(expr, parent)
	{
		this.writeCoercedSelect(expr.type, expr, parent);
	}

	ensureChildBlock()
	{
		if (this.#atChildStart) {
			this.atLineStart = false;
			this.#atChildStart = false;
			this.writeChar(32);
			this.openBlock();
			this.#inChildBlock = true;
		}
	}

	static hasTemporaries(expr)
	{
		if (expr instanceof FuAggregateInitializer) {
			const init = expr;
			return init.items.some(item => GenBase.hasTemporaries(item));
		}
		else if (expr instanceof FuLiteral || expr instanceof FuLambdaExpr)
			return false;
		else if (expr instanceof FuInterpolatedString) {
			const interp = expr;
			return interp.parts.some(part => GenBase.hasTemporaries(part.argument));
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			return symbol.left != null && GenBase.hasTemporaries(symbol.left);
		}
		else if (expr instanceof FuUnaryExpr) {
			const unary = expr;
			return unary.inner != null && (GenBase.hasTemporaries(unary.inner) || unary.inner instanceof FuAggregateInitializer);
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			return GenBase.hasTemporaries(binary.left) || (binary.op == FuToken.IS ? binary.right instanceof FuVar : GenBase.hasTemporaries(binary.right));
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			return GenBase.hasTemporaries(select.cond) || GenBase.hasTemporaries(select.onTrue) || GenBase.hasTemporaries(select.onFalse);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			return GenBase.hasTemporaries(call.method) || call.arguments_.some(arg => GenBase.hasTemporaries(arg));
		}
		else
			throw new Error();
	}

	defineObjectLiteralTemporary(expr)
	{
		let init;
		if ((init = expr.inner) instanceof FuAggregateInitializer) {
			this.ensureChildBlock();
			let id = this.currentTemporaries.indexOf(expr.type);
			if (id < 0) {
				id = this.currentTemporaries.length;
				this.startTemporaryVar(expr.type);
				this.currentTemporaries.push(expr);
			}
			else
				this.currentTemporaries[id] = expr;
			this.writeTemporaryName(id);
			this.write(" = ");
			let dynamic = expr.type;
			this.writeNew(dynamic, FuPriority.ARGUMENT);
			this.endStatement();
			for (const item of init.items) {
				this.writeTemporaryName(id);
				this.#writeAggregateInitField(expr, item);
			}
		}
	}

	writeTemporariesNotSubstring(expr)
	{
		this.writeTemporaries(expr);
	}

	writeOwningTemporary(expr)
	{
	}

	writeArgTemporary(method, param, arg)
	{
	}

	writeTemporaries(expr)
	{
		if (expr instanceof FuVar) {
			const def = expr;
			if (def.value != null) {
				let unary;
				if ((unary = def.value) instanceof FuUnaryExpr && unary.inner instanceof FuAggregateInitializer)
					this.writeTemporaries(unary.inner);
				else
					this.writeTemporaries(def.value);
			}
		}
		else if (expr instanceof FuAggregateInitializer) {
			const init = expr;
			for (const item of init.items) {
				let assign = item;
				this.writeTemporaries(assign.right);
			}
		}
		else if (expr instanceof FuLiteral || expr instanceof FuLambdaExpr) {
		}
		else if (expr instanceof FuInterpolatedString) {
			const interp = expr;
			for (const part of interp.parts)
				this.writeTemporariesNotSubstring(part.argument);
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			if (symbol.left != null) {
				this.writeTemporaries(symbol.left);
				this.writeOwningTemporary(symbol.left);
			}
		}
		else if (expr instanceof FuUnaryExpr) {
			const unary = expr;
			if (unary.inner != null) {
				this.writeTemporaries(unary.inner);
				this.defineObjectLiteralTemporary(unary);
			}
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			this.writeTemporariesNotSubstring(binary.left);
			if (binary.op == FuToken.IS)
				this.defineIsVar(binary);
			else {
				this.writeTemporaries(binary.right);
				if (binary.op != FuToken.ASSIGN)
					this.writeOwningTemporary(binary.right);
			}
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			this.writeTemporaries(select.cond);
			this.writeTemporaries(select.onTrue);
			this.writeTemporaries(select.onFalse);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			this.writeTemporaries(call.method);
			let method = call.method.symbol;
			let param = method.firstParameter();
			for (const arg of call.arguments_) {
				this.writeTemporaries(arg);
				this.writeArgTemporary(method, param, arg);
				param = param.nextVar();
			}
		}
		else
			throw new Error();
	}

	cleanupTemporary(i, temp)
	{
	}

	cleanupTemporaries()
	{
		for (let i = this.currentTemporaries.length; --i >= 0;) {
			let temp = this.currentTemporaries[i];
			if (!(temp instanceof FuType)) {
				this.cleanupTemporary(i, temp);
				this.currentTemporaries[i] = temp.type;
			}
		}
	}

	visitExpr(statement)
	{
		this.writeTemporaries(statement);
		statement.accept(this, FuPriority.STATEMENT);
		this.writeCharLine(59);
		let def;
		if ((def = statement) instanceof FuVar)
			this.writeInitCode(def);
		this.cleanupTemporaries();
	}

	visitConst(statement)
	{
	}

	visitAssert(statement)
	{
		let binary;
		if ((binary = statement.cond) instanceof FuBinaryExpr && binary.op == FuToken.IS && binary.right instanceof FuVar)
			this.writeAssertCast(binary);
		else
			this.writeAssert(statement);
	}

	writeFirstStatements(statements, count)
	{
		for (let i = 0; i < count; i++)
			statements[i].acceptStatement(this);
	}

	writeStatements(statements)
	{
		this.writeFirstStatements(statements, statements.length);
	}

	cleanupBlock(statement)
	{
	}

	trimTemporariesAndCloseBlock(temporariesCount)
	{
		this.currentTemporaries.splice(temporariesCount, this.currentTemporaries.length - temporariesCount);
		this.closeBlock();
	}

	visitBlock(statement)
	{
		if (this.#atChildStart) {
			this.atLineStart = false;
			this.#atChildStart = false;
			this.writeChar(32);
		}
		this.openBlock();
		let temporariesCount = this.currentTemporaries.length;
		this.writeStatements(statement.statements);
		this.cleanupBlock(statement);
		this.trimTemporariesAndCloseBlock(temporariesCount);
	}

	writeChild(statement)
	{
		let wasInChildBlock = this.#inChildBlock;
		this.atLineStart = true;
		this.#atChildStart = true;
		this.#inChildBlock = false;
		let temporariesCount = this.currentTemporaries.length;
		statement.acceptStatement(this);
		if (this.#inChildBlock)
			this.trimTemporariesAndCloseBlock(temporariesCount);
		else if (!(statement instanceof FuBlock))
			this.indent--;
		this.#inChildBlock = wasInChildBlock;
	}

	startBreakGoto()
	{
		this.write("goto fuafterswitch");
	}

	visitBreak(statement)
	{
		let switchStatement;
		if ((switchStatement = statement.loopOrSwitch) instanceof FuSwitch) {
			let gotoId = this.switchesWithGoto.indexOf(switchStatement);
			if (gotoId >= 0) {
				this.startBreakGoto();
				this.visitLiteralLong(BigInt(gotoId), FuPriority.PRIMARY);
				this.writeCharLine(59);
				return;
			}
		}
		this.writeLine("break;");
	}

	visitContinue(statement)
	{
		this.writeLine("continue;");
	}

	visitDoWhile(statement)
	{
		this.write("do");
		this.writeChild(statement.body);
		this.write("while (");
		statement.cond.accept(this, FuPriority.ARGUMENT);
		this.writeLine(");");
	}

	visitFor(statement)
	{
		if (statement.cond != null)
			this.writeTemporaries(statement.cond);
		this.write("for (");
		if (statement.init != null)
			statement.init.accept(this, FuPriority.STATEMENT);
		this.writeChar(59);
		if (statement.cond != null) {
			this.writeChar(32);
			statement.cond.accept(this, FuPriority.ARGUMENT);
		}
		this.writeChar(59);
		if (statement.advance != null) {
			this.writeChar(32);
			statement.advance.accept(this, FuPriority.STATEMENT);
		}
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	writeTryParseFailure(call, onFailure)
	{
		if (!(onFailure instanceof FuReturn || onFailure instanceof FuThrow)) {
			call.method.left.accept(this, FuPriority.ASSIGN);
			this.write(" = 0");
			this.endStatement();
		}
		if (onFailure != null)
			this.flattenBlock(onFailure);
	}

	endTryParse(call, onParsed, statement, onFailure)
	{
		if (onParsed != null)
			this.flattenBlock(onParsed);
		this.closeBlock();
		this.write(statement);
		this.openBlock();
		this.writeTryParseFailure(call, onFailure);
		this.closeBlock();
	}

	writeTryParseStatement(call, onParsed, onFailure)
	{
		throw new Error();
	}

	tryWriteTryParse(expr, onParsed, onFailure)
	{
		let call;
		if ((call = expr) instanceof FuCallExpr) {
			switch (call.method.symbol.id) {
			case FuId.INT_TRY_PARSE:
			case FuId.N_INT_TRY_PARSE:
			case FuId.LONG_TRY_PARSE:
			case FuId.FLOAT_TRY_PARSE:
			case FuId.DOUBLE_TRY_PARSE:
				this.writeTryParseStatement(call, onParsed, onFailure);
				return true;
			default:
				break;
			}
		}
		return false;
	}

	tryWriteIfTryParse(statement)
	{
		let not;
		if ((not = statement.cond) instanceof FuPrefixExpr && not.op == FuToken.EXCLAMATION_MARK)
			return this.tryWriteTryParse(not.inner, statement.onFalse, statement.onTrue);
		return this.tryWriteTryParse(statement.cond, statement.onTrue, statement.onFalse);
	}

	embedIfWhileIsVar(expr, write)
	{
		return false;
	}

	#startIfWhile(expr)
	{
		this.embedIfWhileIsVar(expr, true);
		expr.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	startIf(expr)
	{
		this.write("if (");
		this.#startIfWhile(expr);
	}

	#writeIf(statement)
	{
		this.startIf(statement.cond);
		this.writeChild(statement.onTrue);
		if (statement.onFalse != null) {
			this.write("else");
			let elseIf;
			if ((elseIf = statement.onFalse) instanceof FuIf) {
				let wasInChildBlock = this.#inChildBlock;
				this.atLineStart = true;
				this.#atChildStart = true;
				this.#inChildBlock = false;
				if (!this.embedIfWhileIsVar(elseIf.cond, false))
					this.writeTemporaries(elseIf.cond);
				if (this.#inChildBlock) {
					this.#writeIf(elseIf);
					this.closeBlock();
				}
				else {
					this.atLineStart = false;
					this.#atChildStart = false;
					this.writeChar(32);
					this.#writeIf(elseIf);
				}
				this.#inChildBlock = wasInChildBlock;
			}
			else
				this.writeChild(statement.onFalse);
		}
	}

	visitIf(statement)
	{
		if (!this.embedIfWhileIsVar(statement.cond, false))
			this.writeTemporaries(statement.cond);
		this.#writeIf(statement);
	}

	visitNative(statement)
	{
		this.write(statement.content);
	}

	visitReturn(statement)
	{
		if (statement.value == null)
			this.writeLine("return;");
		else {
			this.writeTemporaries(statement.value);
			this.write("return ");
			this.writeStronglyCoerced(this.currentMethod.type, statement.value);
			this.writeCharLine(59);
			this.cleanupTemporaries();
		}
	}

	defineVar(value)
	{
		let def;
		if ((def = value) instanceof FuVar) {
			this.writeVar(def);
			this.endStatement();
		}
	}

	writeSwitchLabel(statement)
	{
		this.write("fuswitch");
		this.visitLiteralLong(BigInt(this.switchesWithGoto.length), FuPriority.PRIMARY);
		this.switchesWithGoto.push(statement);
		this.write(": ");
	}

	writeSwitchCaseTypeVar(value)
	{
	}

	writeSwitchValue(expr)
	{
		expr.accept(this, FuPriority.ARGUMENT);
	}

	writeSwitchCaseValue(statement, value)
	{
		let when1;
		if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
			this.writeSwitchCaseValue(statement, when1.left);
			this.write(" when ");
			when1.right.accept(this, FuPriority.ARGUMENT);
		}
		else
			this.writeCoercedLiteral(statement.value.type, value);
	}

	writeSwitchCaseBody(statements)
	{
		this.writeStatements(statements);
	}

	writeSwitchCase(statement, kase)
	{
		for (const value of kase.values) {
			this.write("case ");
			this.writeSwitchCaseValue(statement, value);
			this.writeCharLine(58);
		}
		this.indent++;
		this.writeSwitchCaseBody(kase.body);
		this.indent--;
	}

	startSwitch(statement)
	{
		this.write("switch (");
		this.writeSwitchValue(statement.value);
		this.writeLine(") {");
		for (const kase of statement.cases)
			this.writeSwitchCase(statement, kase);
	}

	needsSwitchVar(expr)
	{
		return !expr.isSimple();
	}

	writeSwitchVar(expr)
	{
		this.startTemporaryVar(expr.type);
		this.write("fuSwitchValue = ");
		expr.accept(this, FuPriority.ARGUMENT);
	}

	writeExprOrSwitchValue(switchVar, expr, parent)
	{
		if (switchVar)
			this.write("fuSwitchValue");
		else
			expr.accept(this, parent);
	}

	writeSwitchCaseCond(switchVar, switchValue, value, parent)
	{
		let when1;
		if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
			if (parent > FuPriority.SELECT_COND)
				this.writeChar(40);
			this.writeSwitchCaseCond(switchVar, switchValue, when1.left, FuPriority.COND_AND);
			this.write(" && ");
			when1.right.accept(this, FuPriority.COND_AND);
			if (parent > FuPriority.SELECT_COND)
				this.writeChar(41);
		}
		else
			this.writeEqual(switchVar ? null : switchValue, value, parent, false);
	}

	writeIfCaseBody(body, doWhile, statement, kase)
	{
		let length = FuSwitch.lengthWithoutTrailingBreak(body);
		if (doWhile && FuSwitch.hasEarlyBreak(body)) {
			this.indent++;
			this.writeNewLine();
			this.write("do ");
			this.openBlock();
			this.writeFirstStatements(body, length);
			this.closeBlock();
			this.writeLine("while (false);");
			this.indent--;
		}
		else if (length != 1 || body[0] instanceof FuIf || body[0] instanceof FuSwitch) {
			this.writeChar(32);
			this.openBlock();
			this.writeFirstStatements(body, length);
			this.closeBlock();
		}
		else
			this.writeChild(body[0]);
	}

	writeSwitchAsIfs(statement, doWhile)
	{
		let switchVar = this.needsSwitchVar(statement.value);
		if (switchVar) {
			this.openBlock();
			this.writeSwitchVar(statement.value);
			this.writeCharLine(59);
		}
		for (const kase of statement.cases) {
			for (const value of kase.values) {
				let when1;
				if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
					this.defineVar(when1.left);
					this.writeTemporaries(when1);
				}
				else
					this.writeSwitchCaseTypeVar(value);
			}
		}
		let op = "if (";
		for (const kase of statement.cases) {
			let parent = kase.values.length == 1 ? FuPriority.ARGUMENT : FuPriority.COND_OR;
			for (const value of kase.values) {
				this.write(op);
				this.writeSwitchCaseCond(switchVar, statement.value, value, parent);
				op = " || ";
			}
			this.writeChar(41);
			this.writeIfCaseBody(kase.body, doWhile, statement, kase);
			op = "else if (";
		}
		if (statement.hasDefault()) {
			this.write("else");
			this.writeIfCaseBody(statement.defaultBody, doWhile, statement, null);
		}
		if (switchVar)
			this.closeBlock();
	}

	visitSwitch(statement)
	{
		this.writeTemporaries(statement.value);
		this.startSwitch(statement);
		if (statement.defaultBody.length > 0) {
			this.writeLine("default:");
			this.indent++;
			this.writeSwitchCaseBody(statement.defaultBody);
			this.indent--;
		}
		this.writeCharLine(125);
	}

	writeException()
	{
		this.write("Exception");
	}

	writeExceptionClass(klass)
	{
		if (klass.name == "Exception")
			this.writeException();
		else
			this.writeName(klass);
	}

	writeThrowMessage(expr)
	{
		if (expr != null)
			expr.accept(this, FuPriority.ARGUMENT);
	}

	writeThrowArgument(statement)
	{
		this.writeExceptionClass(statement.class.symbol);
		this.writeChar(40);
		this.writeThrowMessage(statement.message);
		this.writeChar(41);
	}

	visitThrow(statement)
	{
		this.write("throw new ");
		this.writeThrowArgument(statement);
		this.writeCharLine(59);
	}

	visitWhile(statement)
	{
		if (!this.embedIfWhileIsVar(statement.cond, false))
			this.writeTemporaries(statement.cond);
		this.write("while (");
		this.#startIfWhile(statement.cond);
		this.writeChild(statement.body);
	}

	flattenBlock(statement)
	{
		let block;
		if ((block = statement) instanceof FuBlock)
			this.writeStatements(block.statements);
		else
			statement.acceptStatement(this);
	}

	hasInitCode(def)
	{
		return GenBase.#getAggregateInitializer(def) != null;
	}

	needsConstructor(klass)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let field;
			if ((field = symbol) instanceof FuField && this.hasInitCode(field))
				return true;
		}
		return klass.constructor_ != null;
	}

	writeInitField(field)
	{
		this.writeInitCode(field);
	}

	writeConstructorBody(klass)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let field;
			if ((field = symbol) instanceof FuField)
				this.writeInitField(field);
		}
		if (klass.constructor_ != null) {
			this.currentMethod = klass.constructor_;
			let block = klass.constructor_.body;
			this.writeStatements(block.statements);
			this.currentMethod = null;
		}
		this.switchesWithGoto.length = 0;
		this.currentTemporaries.length = 0;
	}

	writeParameter(param)
	{
		this.writeTypeAndName(param);
	}

	writeRemainingParameters(method, first, defaultArguments)
	{
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			if (!first)
				this.write(", ");
			first = false;
			this.writeParameter(param);
			if (defaultArguments)
				this.writeVarInit(param);
		}
		this.writeChar(41);
	}

	writeParameters(method, defaultArguments)
	{
		this.writeChar(40);
		this.writeRemainingParameters(method, true, defaultArguments);
	}

	isShortMethod(method)
	{
		return false;
	}

	writeBody(method)
	{
		if (method.callType == FuCallType.ABSTRACT)
			this.writeCharLine(59);
		else {
			this.currentMethod = method;
			if (this.isShortMethod(method)) {
				this.write(" => ");
				let ret = method.body;
				this.writeCoerced(method.type, ret.value, FuPriority.ARGUMENT);
				this.writeCharLine(59);
			}
			else {
				this.writeNewLine();
				this.openBlock();
				this.flattenBlock(method.body);
				this.closeBlock();
			}
			this.currentMethod = null;
		}
	}

	writePublic(container)
	{
		if (container.isPublic)
			this.write("public ");
	}

	writeEnumValue(konst, withValue)
	{
		this.writeDoc(konst.documentation);
		this.writeName(konst);
		if (withValue && !(konst.value instanceof FuImplicitEnumValue)) {
			this.write(" = ");
			konst.value.accept(this, FuPriority.ARGUMENT);
		}
	}

	visitEnumValue(konst, previous)
	{
		if (previous != null)
			this.writeCharLine(44);
		this.writeEnumValue(konst, true);
	}

	writeRegexOptionsEnum(program)
	{
		if (program.regexOptionsEnum)
			this.writeEnum(program.system.regexOptionsEnum);
	}

	startClass(klass, suffix, extendsClause)
	{
		this.write("class ");
		this.write(klass.name);
		this.write(suffix);
		if (klass.hasBaseClass()) {
			this.write(extendsClause);
			this.writeExceptionClass(klass.parent);
		}
	}

	openClass(klass, suffix, extendsClause)
	{
		this.startClass(klass, suffix, extendsClause);
		this.writeNewLine();
		this.openBlock();
	}

	writeMembers(klass, constArrays)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			if (symbol instanceof FuConst) {
				const konst = symbol;
				this.writeConst(konst);
			}
			else if (symbol instanceof FuField) {
				const field = symbol;
				this.writeField(field);
			}
			else if (symbol instanceof FuMethod) {
				const method = symbol;
				this.writeMethod(method);
				this.switchesWithGoto.length = 0;
				this.currentTemporaries.length = 0;
			}
			else if (symbol instanceof FuNative) {
				const nat = symbol;
				this.visitNative(nat);
			}
			else
				throw new Error();
		}
		if (constArrays) {
			for (const konst of klass.constArrays)
				this.writeConst(konst);
		}
	}

	writeBaseClass(klass, program)
	{
		if (klass.name == "Exception")
			return false;
		if (this.writtenTypes.has(klass))
			return false;
		this.writtenTypes.add(klass);
		let baseClass;
		if ((baseClass = klass.parent) instanceof FuClass)
			this.writeClass(baseClass, program);
		return true;
	}

	writeTypes(program)
	{
		this.writeRegexOptionsEnum(program);
		for (let type = program.first; type != null; type = type.next) {
			if (type instanceof FuClass) {
				const klass = type;
				this.writeClass(klass, program);
			}
			else if (type instanceof FuEnum) {
				const enu = type;
				this.writeEnum(enu);
			}
			else
				throw new Error();
		}
	}
}

export class GenTyped extends GenBase
{

	writeCoercedLiteral(type, expr)
	{
		expr.accept(this, FuPriority.ARGUMENT);
		if (type != null && type.id == FuId.FLOAT_TYPE && expr instanceof FuLiteralDouble)
			this.writeChar(102);
	}

	writeTypeAndName(value)
	{
		this.writeType(value.type, true);
		this.writeChar(32);
		this.writeName(value);
	}

	visitAggregateInitializer(expr)
	{
		this.write("{ ");
		this.writeCoercedLiterals(expr.type.asClassType().getElementType(), expr.items);
		this.write(" }");
	}

	writeArrayStorageLength(expr, parent)
	{
		let array = expr.type;
		this.visitLiteralLong(BigInt(array.length), parent);
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.write("new ");
		this.writeType(elementType.getBaseType(), false);
		this.writeChar(91);
		lengthExpr.accept(this, FuPriority.ARGUMENT);
		this.writeChar(93);
		while (elementType.isArray()) {
			this.writeChar(91);
			let arrayStorage;
			if ((arrayStorage = elementType) instanceof FuArrayStorageType)
				arrayStorage.lengthExpr.accept(this, FuPriority.ARGUMENT);
			this.writeChar(93);
			elementType = elementType.asClassType().getElementType();
		}
	}

	getOneAscii(expr)
	{
		let literal;
		return (literal = expr) instanceof FuLiteralString ? literal.getOneAscii() : -1;
	}

	writeCharMethodCall(obj, method, arg)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(46);
		this.write(method);
		this.writeChar(40);
		if (!(arg instanceof FuLiteralChar))
			this.write("(char) ");
		arg.accept(this, FuPriority.PRIMARY);
		this.writeChar(41);
	}

	static isNarrower(left, right)
	{
		switch (left) {
		case FuId.S_BYTE_RANGE:
			switch (right) {
			case FuId.BYTE_RANGE:
			case FuId.SHORT_RANGE:
			case FuId.U_SHORT_RANGE:
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
			case FuId.LONG_TYPE:
			case FuId.FLOAT_INT_TYPE:
				return true;
			default:
				return false;
			}
		case FuId.BYTE_RANGE:
			switch (right) {
			case FuId.S_BYTE_RANGE:
			case FuId.SHORT_RANGE:
			case FuId.U_SHORT_RANGE:
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
			case FuId.LONG_TYPE:
			case FuId.FLOAT_INT_TYPE:
				return true;
			default:
				return false;
			}
		case FuId.SHORT_RANGE:
			switch (right) {
			case FuId.U_SHORT_RANGE:
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
			case FuId.LONG_TYPE:
			case FuId.FLOAT_INT_TYPE:
				return true;
			default:
				return false;
			}
		case FuId.U_SHORT_RANGE:
			switch (right) {
			case FuId.SHORT_RANGE:
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
			case FuId.LONG_TYPE:
			case FuId.FLOAT_INT_TYPE:
				return true;
			default:
				return false;
			}
		case FuId.INT_TYPE:
			return right == FuId.LONG_TYPE || right == FuId.FLOAT_INT_TYPE;
		case FuId.LONG_TYPE:
			return right == FuId.FLOAT_INT_TYPE;
		default:
			return false;
		}
	}

	getStaticCastInner(type, expr)
	{
		let binary;
		let rightMask;
		if ((binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.AND && (rightMask = binary.right) instanceof FuLiteralLong && type instanceof FuIntegerType) {
			let mask;
			switch (type.id) {
			case FuId.S_BYTE_RANGE:
			case FuId.BYTE_RANGE:
				mask = 0xffn;
				break;
			case FuId.SHORT_RANGE:
			case FuId.U_SHORT_RANGE:
				mask = 0xffffn;
				break;
			case FuId.INT_TYPE:
				mask = 0xffffffffn;
				break;
			default:
				return expr;
			}
			if ((rightMask.value & mask) == mask)
				return binary.left;
		}
		return expr;
	}

	writeStaticCastType(type)
	{
		this.writeChar(40);
		this.writeType(type, false);
		this.write(") ");
	}

	writeStaticCast(type, expr)
	{
		this.writeStaticCastType(type);
		this.getStaticCastInner(type, expr).accept(this, FuPriority.PRIMARY);
	}

	writeNotPromoted(type, expr)
	{
		if (type instanceof FuIntegerType && GenTyped.isNarrower(type.id, this.getTypeId(expr.type, true)))
			this.writeStaticCast(type, expr);
		else
			this.writeCoercedLiteral(type, expr);
	}

	isPromoted(expr)
	{
		let binary;
		return !((binary = expr) instanceof FuBinaryExpr && (binary.op == FuToken.LEFT_BRACKET || binary.hasSideEffect()));
	}

	writeAssignRight(expr)
	{
		if (expr.left.isIndexing()) {
			if (expr.right instanceof FuLiteralLong) {
				this.writeCoercedLiteral(expr.left.type, expr.right);
				return;
			}
			let leftTypeId = expr.left.type.id;
			let rightTypeId = this.getTypeId(expr.right.type, this.isPromoted(expr.right));
			if (leftTypeId == FuId.S_BYTE_RANGE && rightTypeId == FuId.S_BYTE_RANGE) {
				expr.right.accept(this, FuPriority.ASSIGN);
				return;
			}
			if (GenTyped.isNarrower(leftTypeId, rightTypeId)) {
				this.writeStaticCast(expr.left.type, expr.right);
				return;
			}
		}
		super.writeAssignRight(expr);
	}

	writeCoercedInternal(type, expr, parent)
	{
		if (type instanceof FuIntegerType && type.id != FuId.LONG_TYPE && expr.type.id == FuId.LONG_TYPE)
			this.writeStaticCast(type, expr);
		else if (type.id == FuId.FLOAT_TYPE && expr.type.id == FuId.DOUBLE_TYPE) {
			let literal;
			if ((literal = expr) instanceof FuLiteralDouble) {
				this.visitLiteralDouble(literal.value);
				this.writeChar(102);
			}
			else
				this.writeStaticCast(type, expr);
		}
		else if (type instanceof FuIntegerType && expr.type.id == FuId.FLOAT_INT_TYPE) {
			let call;
			if ((call = expr) instanceof FuCallExpr && call.method.symbol.id == FuId.MATH_TRUNCATE) {
				expr = call.arguments_[0];
				let literal;
				if ((literal = expr) instanceof FuLiteralDouble) {
					this.visitLiteralLong(BigInt(Math.trunc(literal.value)), parent);
					return;
				}
			}
			this.writeStaticCast(type, expr);
		}
		else
			super.writeCoercedInternal(type, expr, parent);
	}

	writeCharAt(expr)
	{
		this.writeIndexing(expr.left, expr.right);
	}

	writeStringMethodArgs(method, args)
	{
		let c = this.getOneAscii(args[0]);
		if (c >= 0) {
			this.writeChar(40);
			this.visitLiteralChar(c);
			if (args.length != 1) {
				console.assert(args.length == 2);
				this.write(", ");
				args[1].accept(this, FuPriority.ARGUMENT);
			}
			this.writeChar(41);
		}
		else
			this.writeCoercedArgsInParentheses(method, args);
	}

	writeMathFloating(type, method, args)
	{
		this.writeLowercase(method.name);
		this.writeChar(40);
		let param = method.firstParameter();
		let first = true;
		for (const arg of args) {
			if (!first)
				this.write(", ");
			first = false;
			if (type.id == FuId.FLOAT_TYPE && arg.type instanceof FuIntegerType)
				this.writeStaticCast(type, arg);
			else
				arg.accept(this, FuPriority.ARGUMENT);
			param = param.nextVar();
		}
		this.writeChar(41);
	}

	startTemporaryVar(type)
	{
		this.writeType(type, true);
		this.writeChar(32);
	}

	writeAssertCast(expr)
	{
		let def = expr.right;
		this.writeTypeAndName(def);
		this.write(" = ");
		this.writeStaticCast(def.type, expr.left);
		this.writeCharLine(59);
	}

	writeExceptionConstructor(klass, s)
	{
		this.write("public ");
		this.write(klass.name);
		this.writeLine(s);
	}
}

export class GenCCppD extends GenTyped
{

	visitLiteralLong(i, parent)
	{
		if (i == -2147483648) {
			if (GenCCppD.needAddParentheses(parent))
				this.writeChar(40);
			this.write("-2147483647 - 1");
			if (GenCCppD.needAddParentheses(parent))
				this.writeChar(41);
		}
		else if (i == -9223372036854775808) {
			if (GenCCppD.needAddParentheses(parent))
				this.writeChar(40);
			this.write("-9223372036854775807 - 1");
			if (GenCCppD.needAddParentheses(parent))
				this.writeChar(41);
		}
		else
			super.visitLiteralLong(i, parent);
	}

	writeCoercedInternal(type, expr, parent)
	{
		if ((type.id == FuId.INT_TYPE || type instanceof FuRangeType) && expr.type.id == FuId.N_INT_TYPE)
			this.writeStaticCast(type, expr);
		else
			super.writeCoercedInternal(type, expr, parent);
	}

	visitConst(statement)
	{
		if (statement.type instanceof FuArrayStorageType)
			this.writeConst(statement);
	}

	writeSwitchAsIfsWithGoto(statement)
	{
		if (statement.cases.some(kase => FuSwitch.hasEarlyBreakAndContinue(kase.body)) || FuSwitch.hasEarlyBreakAndContinue(statement.defaultBody)) {
			let gotoId = this.switchesWithGoto.length;
			this.switchesWithGoto.push(statement);
			this.writeSwitchAsIfs(statement, false);
			this.write("fuafterswitch");
			this.visitLiteralLong(BigInt(gotoId), FuPriority.PRIMARY);
			this.writeLine(": ;");
		}
		else
			this.writeSwitchAsIfs(statement, true);
	}
}

export class GenCCpp extends GenCCppD
{
	hasJsonElement;

	writeDocCode(s)
	{
		if (s == "null")
			this.visitLiteralNull();
		else
			this.writeXmlDoc(s, true);
	}

	#writeCIncludes()
	{
		this.writeIncludes("#include <", ">");
	}

	getLiteralChars()
	{
		return 127;
	}

	writeNumericType(id)
	{
		switch (id) {
		case FuId.S_BYTE_RANGE:
			this.includeStdInt();
			this.write("int8_t");
			break;
		case FuId.BYTE_RANGE:
			this.includeStdInt();
			this.write("uint8_t");
			break;
		case FuId.SHORT_RANGE:
			this.includeStdInt();
			this.write("int16_t");
			break;
		case FuId.U_SHORT_RANGE:
			this.includeStdInt();
			this.write("uint16_t");
			break;
		case FuId.INT_TYPE:
			this.write("int");
			break;
		case FuId.N_INT_TYPE:
			this.includeStdDef();
			this.write("ptrdiff_t");
			break;
		case FuId.LONG_TYPE:
			this.includeStdInt();
			this.write("int64_t");
			break;
		case FuId.FLOAT_TYPE:
			this.write("float");
			break;
		case FuId.DOUBLE_TYPE:
			this.write("double");
			break;
		default:
			throw new Error();
		}
	}

	writeArrayLength(expr, parent)
	{
		if (parent > FuPriority.ADD)
			this.writeChar(40);
		this.write("argc - 1");
		if (parent > FuPriority.ADD)
			this.writeChar(41);
	}

	writeArgsIndexing(index)
	{
		this.write("argv[");
		let literal;
		if ((literal = index) instanceof FuLiteralLong)
			this.visitLiteralLong(1n + literal.value, FuPriority.ARGUMENT);
		else {
			this.write("1 + ");
			index.accept(this, FuPriority.ADD);
		}
		this.writeChar(93);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.MATH_NA_N:
			this.includeMath();
			this.write("NAN");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.includeMath();
			this.write("-INFINITY");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.includeMath();
			this.write("INFINITY");
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	static isStringEmpty(expr)
	{
		let symbol;
		if ((symbol = expr.left) instanceof FuSymbolReference && symbol.symbol.id == FuId.STRING_LENGTH && expr.right.isLiteralZero())
			return symbol.left;
		return null;
	}

	writeEqual(left, right, parent, not)
	{
		let leftClass;
		let rightClass;
		if (left != null && (leftClass = left.type) instanceof FuClassType && (rightClass = right.type) instanceof FuClassType && leftClass.class.id != FuId.STRING_CLASS) {
			let coercedType;
			if (leftClass.isAssignableFrom(rightClass))
				coercedType = left.type;
			else if (rightClass.isAssignableFrom(leftClass))
				coercedType = right.type;
			else
				coercedType = Object.assign(new FuClassType(), { class: leftClass.class.getLowestCommonAncestor(rightClass.class), nullable: true, typeArg0: leftClass.typeArg0, typeArg1: leftClass.typeArg1 });
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.writeCoerced(coercedType, left, FuPriority.EQUALITY);
			this.write(GenCCpp.getEqOp(not));
			this.writeCoerced(coercedType, right, FuPriority.EQUALITY);
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
		}
		else
			super.writeEqual(left, right, parent, not);
	}

	writeArrayPtrAdd(array, index)
	{
		if (index.isLiteralZero())
			this.writeArrayPtr(array, FuPriority.ARGUMENT);
		else {
			this.writeArrayPtr(array, FuPriority.ADD);
			this.write(" + ");
			index.accept(this, FuPriority.MUL);
		}
	}

	static isStringSubstring(expr)
	{
		let call;
		if ((call = expr) instanceof FuCallExpr) {
			let id = call.method.symbol.id;
			if ((id == FuId.STRING_SUBSTRING && call.arguments_.length == 2) || id == FuId.U_T_F8_GET_STRING)
				return call;
		}
		return null;
	}

	static isUTF8GetString(call)
	{
		return call.method.symbol.id == FuId.U_T_F8_GET_STRING;
	}

	static isTrimSubstring(expr)
	{
		let call = GenCCpp.isStringSubstring(expr.right);
		let leftSymbol;
		if (call != null && !GenCCpp.isUTF8GetString(call) && (leftSymbol = expr.left) instanceof FuSymbolReference && call.method.left.isReferenceTo(leftSymbol.symbol) && call.arguments_[0].isLiteralZero())
			return call.arguments_[1];
		return null;
	}

	writeStringLiteralWithNewLine(s)
	{
		this.writeChar(34);
		this.write(s);
		this.write("\\n\"");
	}

	writeUnreachable(statement)
	{
		this.write("abort();");
		if (statement.message != null) {
			this.write(" // ");
			statement.message.accept(this, FuPriority.ARGUMENT);
		}
		this.writeNewLine();
	}

	writeAssert(statement)
	{
		if (statement.completesNormally()) {
			this.writeTemporaries(statement.cond);
			this.includeAssert();
			this.write("assert(");
			if (statement.message == null)
				statement.cond.accept(this, FuPriority.ARGUMENT);
			else {
				statement.cond.accept(this, FuPriority.COND_AND);
				this.write(" && ");
				statement.message.accept(this, FuPriority.ARGUMENT);
			}
			this.writeLine(");");
		}
		else
			this.writeUnreachable(statement);
	}

	visitReturn(statement)
	{
		if (statement.value == null && this.currentMethod.id == FuId.MAIN)
			this.writeLine("return 0;");
		else
			super.visitReturn(statement);
	}

	visitSwitch(statement)
	{
		if (statement.value.type instanceof FuStringType || statement.hasWhen())
			this.writeSwitchAsIfsWithGoto(statement);
		else
			super.visitSwitch(statement);
	}

	writeMethods(klass)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let method;
			if ((method = symbol) instanceof FuMethod) {
				this.writeMethod(method);
				this.currentTemporaries.length = 0;
			}
		}
	}

	writeClass(klass, program)
	{
		if (!this.writeBaseClass(klass, program))
			return;
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let field;
			let storage;
			if ((field = symbol) instanceof FuField && (storage = field.type.getBaseType()) instanceof FuStorageType && storage.class.id == FuId.NONE)
				this.writeClass(storage.class, program);
		}
		this.writeClassInternal(klass);
	}

	static #changeExtension(path, ext)
	{
		let extIndex = path.length;
		for (let i = extIndex; --i >= 0 && path.charCodeAt(i) != 47 && path.charCodeAt(i) != 92;) {
			if (path.charCodeAt(i) == 46) {
				extIndex = i;
				break;
			}
		}
		return path.substring(0, extIndex) + ext;
	}

	createHeaderFile(outputFile, headerExt)
	{
		this.createFile(null, GenCCpp.#changeExtension(outputFile, headerExt));
		this.writeLine("#pragma once");
		this.#writeCIncludes();
	}

	static #getFilenameWithoutExtension(path)
	{
		let pathLength = path.length;
		let extIndex = pathLength;
		let i = pathLength;
		while (--i >= 0 && path.charCodeAt(i) != 47 && path.charCodeAt(i) != 92) {
			if (path.charCodeAt(i) == 46 && extIndex == pathLength)
				extIndex = i;
		}
		i++;
		return path.substring(i, i + extIndex - i);
	}

	createImplementationFile(program, outputFile, headerExt)
	{
		this.createFile(null, outputFile);
		this.writeTopLevelNatives(program);
		this.#writeCIncludes();
		this.write("#include \"");
		this.write(GenCCpp.#getFilenameWithoutExtension(outputFile));
		this.write(headerExt);
		this.writeCharLine(34);
	}
}

export class GenC extends GenCCpp
{
	namespace;
	#intFunctions = new Set();
	#nIntFunctions = new Set();
	#longFunctions = new Set();
	#floatTryParse;
	#doubleTryParse;
	#stringAssign;
	#stringSubstring;
	#stringAppend;
	#stringIndexOf;
	#stringLastIndexOf;
	#stringEndsWith;
	#stringReplace;
	#stringFormat;
	#textWriterWriteCodePoint;
	#consoleReadLine;
	#matchFind;
	#matchPos;
	#ptrConstruct;
	#sharedMake;
	#sharedAddRef;
	#sharedRelease;
	#sharedAssign;
	#listFrees = new Set();
	#treeCompareInteger;
	#treeCompareString;
	#compares = new Set();
	#contains = new Set();
	#dateTimeOffsetUtcNowToUnixTimeMilliseconds;
	#varsToDestruct = [];
	#conditionVarInScope;
	currentClass;

	getTargetName()
	{
		return "C";
	}

	writeSelfDoc(method)
	{
		if (method.callType == FuCallType.STATIC)
			return;
		this.write(" * @param self This <code>");
		this.writeName(method.parent);
		this.writeLine("</code>.");
	}

	writeReturnDoc(method)
	{
		if (method.throws.length == 0)
			return;
		this.write(" * @return <code>");
		this.#writeThrowReturnValue(method, false);
		this.writeLine("</code> on error.");
	}

	writeThrowsDoc(decl)
	{
	}

	includeStdInt()
	{
		this.include("stdint.h");
	}

	includeStdDef()
	{
		this.include("stddef.h");
	}

	includeAssert()
	{
		this.include("assert.h");
	}

	includeMath()
	{
		this.include("math.h");
	}

	includeStdBool()
	{
		this.include("stdbool.h");
	}

	visitLiteralNull()
	{
		this.write("NULL");
	}

	writePrintfLongPrefix()
	{
		this.write("ll");
	}

	#writePrintfIntPrefix(type)
	{
		if (type == FuId.LONG_TYPE)
			this.writePrintfLongPrefix();
		else if (type == FuId.N_INT_TYPE)
			this.writeChar(116);
	}

	writePrintfWidth(part)
	{
		super.writePrintfWidth(part);
		if (GenC.isStringSubstring(part.argument) != null) {
			console.assert(part.precision < 0);
			this.write(".*");
		}
		if (part.format == 85 || part.format == 117)
			this.writeChar(108);
		else
			this.#writePrintfIntPrefix(part.argument.type.id);
	}

	writeInterpolatedStringArgBase(expr)
	{
		if (expr.type.id == FuId.LONG_TYPE) {
			this.write("(long long) ");
			expr.accept(this, FuPriority.PRIMARY);
		}
		else
			expr.accept(this, FuPriority.ARGUMENT);
	}

	#writeStringPtrAdd(call, cast)
	{
		if (GenC.isUTF8GetString(call)) {
			if (cast)
				this.write("(const char *) ");
			this.writeArrayPtrAdd(call.arguments_[0], call.arguments_[1]);
		}
		else
			this.writeArrayPtrAdd(call.method.left, call.arguments_[0]);
	}

	static #isDictionaryClassStgIndexing(expr)
	{
		let indexing;
		let dict;
		return (indexing = expr) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET && (dict = indexing.left.type) instanceof FuClassType && dict.class.typeParameterCount == 2 && dict.getValueType() instanceof FuStorageType;
	}

	startTemporaryVar(type)
	{
		this.#startDefinition(type, true, true);
	}

	#writeUpcast(resultClass, klass)
	{
		for (; klass != resultClass; klass = klass.parent)
			this.write(".base");
	}

	#writeClassPtr(resultClass, expr, parent)
	{
		let storage;
		let ptr;
		if ((storage = expr.type) instanceof FuStorageType && storage.class.id == FuId.NONE && !GenC.#isDictionaryClassStgIndexing(expr)) {
			this.writeChar(38);
			expr.accept(this, FuPriority.PRIMARY);
			this.#writeUpcast(resultClass, storage.class);
		}
		else if ((ptr = expr.type) instanceof FuClassType && ptr.class != resultClass) {
			this.writeChar(38);
			this.writePostfix(expr, "->base");
			this.#writeUpcast(resultClass, ptr.class.parent);
		}
		else
			expr.accept(this, parent);
	}

	writeInterpolatedStringArg(part)
	{
		let expr = part.argument;
		let call = GenC.isStringSubstring(expr);
		if (call != null) {
			GenC.#getStringSubstringLength(call).accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeStringPtrAdd(call, true);
		}
		else {
			let klass;
			if ((klass = expr.type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS) {
				this.write(this.namespace);
				this.write(klass.class.name);
				this.write("_ToString(");
				this.#writeClassPtr(klass.class, expr, FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else
				this.writeInterpolatedStringArgBase(expr);
		}
	}

	visitInterpolatedString(expr, parent)
	{
		if (this.tryWriteTemporary(expr))
			return;
		this.include("stdarg.h");
		this.include("stdio.h");
		this.#stringFormat = true;
		this.write("FuString_Format(");
		this.writePrintf(expr, false);
	}

	writeCamelCaseNotKeyword(name)
	{
		switch (name) {
		case "this":
			this.write("self");
			break;
		case "Asm":
		case "Assert":
		case "Auto":
		case "Bool":
		case "Break":
		case "Byte":
		case "Case":
		case "Char":
		case "Class":
		case "Const":
		case "Continue":
		case "Default":
		case "Do":
		case "Double":
		case "Else":
		case "Enum":
		case "Extern":
		case "False":
		case "Float":
		case "For":
		case "Foreach":
		case "Goto":
		case "If":
		case "Inline":
		case "Int":
		case "Long":
		case "Nullptr":
		case "Register":
		case "Restrict":
		case "Return":
		case "Short":
		case "Signed":
		case "Sizeof":
		case "Static":
		case "Struct":
		case "Switch":
		case "True":
		case "Typedef":
		case "Typeof":
		case "Union":
		case "Unsigned":
		case "Void":
		case "Volatile":
		case "While":
		case "asm":
		case "auto":
		case "char":
		case "extern":
		case "goto":
		case "inline":
		case "nullptr":
		case "register":
		case "restrict":
		case "signed":
		case "sizeof":
		case "struct":
		case "typedef":
		case "typeof":
		case "union":
		case "unsigned":
		case "volatile":
			this.writeCamelCase(name);
			this.writeChar(95);
			break;
		default:
			this.writeCamelCase(name);
			break;
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType) {
			this.write(this.namespace);
			this.write(symbol.name);
		}
		else if (symbol instanceof FuMethod) {
			this.write(this.namespace);
			this.write(symbol.parent.name);
			this.writeChar(95);
			this.write(symbol.name);
		}
		else if (symbol instanceof FuConst) {
			if (symbol.parent instanceof FuContainerType) {
				this.write(this.namespace);
				this.write(symbol.parent.name);
				this.writeChar(95);
			}
			this.writeUppercaseWithUnderscores(symbol.name);
		}
		else
			this.writeCamelCaseNotKeyword(symbol.name);
	}

	#writeForeachArrayIndexing(forEach, symbol)
	{
		if (forEach.collection.type.id == FuId.MAIN_ARGS_TYPE)
			this.write("argv");
		else
			forEach.collection.accept(this, FuPriority.PRIMARY);
		this.writeChar(91);
		this.writeCamelCaseNotKeyword(symbol.name);
		this.writeChar(93);
	}

	#writeSelfForField(fieldClass)
	{
		console.assert(fieldClass instanceof FuClass);
		this.write("self->");
		for (let klass = this.currentClass; klass != fieldClass; klass = klass.parent)
			this.write("base.");
	}

	writeLocalName(symbol, parent)
	{
		let forEach;
		if ((forEach = symbol.parent) instanceof FuForeach) {
			let klass = forEach.collection.type;
			{
				const fuSwitchValue = klass.class.id;
				let elementClass;
				if (fuSwitchValue == FuId.STRING_CLASS || (fuSwitchValue == FuId.LIST_CLASS && (!(klass.getElementType() instanceof FuStorageType) || ((elementClass = klass.getElementType()) instanceof FuClassType && elementClass.class.id == FuId.LIST_CLASS)))) {
					if (parent == FuPriority.PRIMARY)
						this.writeChar(40);
					this.writeChar(42);
					this.writeCamelCaseNotKeyword(symbol.name);
					if (parent == FuPriority.PRIMARY)
						this.writeChar(41);
					return;
				}
				else if (fuSwitchValue == FuId.ARRAY_STORAGE_CLASS) {
					if (klass.getElementType() instanceof FuStorageType) {
						if (parent > FuPriority.ADD)
							this.writeChar(40);
						forEach.collection.accept(this, FuPriority.ADD);
						this.write(" + ");
						this.writeCamelCaseNotKeyword(symbol.name);
						if (parent > FuPriority.ADD)
							this.writeChar(41);
					}
					else
						this.#writeForeachArrayIndexing(forEach, symbol);
					return;
				}
			}
		}
		if (symbol instanceof FuField)
			this.#writeSelfForField(symbol.parent);
		this.writeName(symbol);
	}

	#writeMatchProperty(expr, which)
	{
		this.#matchPos = true;
		this.write("FuMatch_GetPos(");
		expr.left.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		this.visitLiteralLong(BigInt(which), FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.STRING_LENGTH:
			this.writeStringLength(expr.left);
			break;
		case FuId.CONSOLE_ERROR:
			this.include("stdio.h");
			this.write("stderr");
			break;
		case FuId.CONSOLE_OUT:
			this.include("stdio.h");
			this.write("stdout");
			break;
		case FuId.LIST_COUNT:
		case FuId.STACK_COUNT:
			this.writePostfix(expr.left, "->len");
			break;
		case FuId.QUEUE_COUNT:
			expr.left.accept(this, FuPriority.PRIMARY);
			if (expr.left.type instanceof FuStorageType)
				this.writeChar(46);
			else
				this.write("->");
			this.write("length");
			break;
		case FuId.HASH_SET_COUNT:
		case FuId.DICTIONARY_COUNT:
			this.writeCall("g_hash_table_size", expr.left);
			break;
		case FuId.SORTED_SET_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
			this.writeCall("g_tree_nnodes", expr.left);
			break;
		case FuId.MATCH_START:
			this.#writeMatchProperty(expr, 0);
			break;
		case FuId.MATCH_END:
			this.#writeMatchProperty(expr, 1);
			break;
		case FuId.MATCH_LENGTH:
			this.#writeMatchProperty(expr, 2);
			break;
		case FuId.MATCH_VALUE:
			if (!this.tryWriteTemporary(expr)) {
				this.write("g_match_info_fetch(");
				expr.left.accept(this, FuPriority.ARGUMENT);
				this.write(", 0)");
			}
			break;
		default:
			if (expr.symbol.type.id == FuId.MAIN_ARGS_TYPE)
				this.write("(const char *const *) (argv + 1)");
			else if (expr.left == null || expr.symbol instanceof FuConst)
				this.writeLocalName(expr.symbol, parent);
			else if (GenC.#isDictionaryClassStgIndexing(expr.left)) {
				this.writePostfix(expr.left, "->");
				this.writeName(expr.symbol);
			}
			else {
				let symbol;
				let forEach;
				let array;
				if ((symbol = expr.left) instanceof FuSymbolReference && (forEach = symbol.symbol.parent) instanceof FuForeach && (array = forEach.collection.type) instanceof FuArrayStorageType) {
					this.#writeForeachArrayIndexing(forEach, symbol.symbol);
					this.#writeMemberAccess(array.getElementType(), expr.symbol.parent);
					this.writeName(expr.symbol);
				}
				else
					super.visitSymbolReference(expr, parent);
			}
			break;
		}
	}

	#writeGlib(s)
	{
		this.include("glib.h");
		this.write(s);
	}

	writeStringPtrType()
	{
		this.write("const char *");
	}

	writeClassType(klass, space)
	{
		switch (klass.class.id) {
		case FuId.NONE:
		case FuId.JSON_ELEMENT_CLASS:
			if (!(klass instanceof FuReadWriteClassType))
				this.write("const ");
			this.writeName(klass.class);
			if (!(klass instanceof FuStorageType))
				this.write(" *");
			else if (space)
				this.writeChar(32);
			break;
		case FuId.STRING_CLASS:
			if (klass.id == FuId.STRING_STORAGE_TYPE)
				this.write("char *");
			else
				this.writeStringPtrType();
			break;
		case FuId.LIST_CLASS:
		case FuId.STACK_CLASS:
			this.#writeGlib("GArray *");
			break;
		case FuId.QUEUE_CLASS:
			this.#writeGlib("GQueue ");
			if (!(klass instanceof FuStorageType))
				this.writeChar(42);
			break;
		case FuId.HASH_SET_CLASS:
		case FuId.DICTIONARY_CLASS:
			this.#writeGlib("GHashTable *");
			break;
		case FuId.SORTED_SET_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
			this.#writeGlib("GTree *");
			break;
		case FuId.TEXT_WRITER_CLASS:
			this.include("stdio.h");
			this.write("FILE *");
			break;
		case FuId.STRING_WRITER_CLASS:
			this.#writeGlib("GString *");
			break;
		case FuId.REGEX_CLASS:
			if (!(klass instanceof FuReadWriteClassType))
				this.write("const ");
			this.#writeGlib("GRegex *");
			break;
		case FuId.MATCH_CLASS:
			if (!(klass instanceof FuReadWriteClassType))
				this.write("const ");
			this.#writeGlib("GMatchInfo *");
			break;
		case FuId.LOCK_CLASS:
			this.notYet(klass, "Lock");
			this.include("threads.h");
			this.write("mtx_t ");
			break;
		default:
			this.notSupported(klass, klass.class.name);
			break;
		}
	}

	#writeArrayPrefix(type)
	{
		let array;
		if ((array = type) instanceof FuClassType && array.isArray()) {
			this.#writeArrayPrefix(array.getElementType());
			if (!(type instanceof FuArrayStorageType)) {
				if (array.getElementType() instanceof FuArrayStorageType)
					this.writeChar(40);
				if (!(type instanceof FuReadWriteClassType))
					this.write("const ");
				this.writeChar(42);
			}
		}
	}

	#startDefinition(type, promote, space)
	{
		let baseType = type.getBaseType();
		if (baseType instanceof FuIntegerType) {
			this.writeNumericType(this.getTypeId(baseType, promote && type == baseType));
			if (space)
				this.writeChar(32);
		}
		else if (baseType instanceof FuEnum) {
			if (baseType.id == FuId.BOOL_TYPE) {
				this.includeStdBool();
				this.write("bool");
			}
			else
				this.writeName(baseType);
			if (space)
				this.writeChar(32);
		}
		else if (baseType instanceof FuClassType) {
			const klass = baseType;
			this.writeClassType(klass, space);
		}
		else {
			this.write(baseType.name);
			if (space)
				this.writeChar(32);
		}
		this.#writeArrayPrefix(type);
	}

	#endDefinition(type)
	{
		while (type.isArray()) {
			let elementType = type.asClassType().getElementType();
			let arrayStorage;
			if ((arrayStorage = type) instanceof FuArrayStorageType) {
				this.writeChar(91);
				this.visitLiteralLong(BigInt(arrayStorage.length), FuPriority.ARGUMENT);
				this.writeChar(93);
			}
			else if (elementType instanceof FuArrayStorageType)
				this.writeChar(41);
			type = elementType;
		}
	}

	#writeReturnType(method)
	{
		if (method.type.id == FuId.VOID_TYPE && method.throws.length > 0) {
			this.includeStdBool();
			this.write("bool ");
		}
		else
			this.#startDefinition(method.type, true, true);
	}

	writeType(type, promote)
	{
		let arrayPtr;
		this.#startDefinition(type, promote, (arrayPtr = type) instanceof FuClassType && arrayPtr.class.id == FuId.ARRAY_PTR_CLASS);
		this.#endDefinition(type);
	}

	writeTypeAndName(value)
	{
		this.#startDefinition(value.type, true, true);
		this.writeName(value);
		this.#endDefinition(value.type);
	}

	#writeDynamicArrayCast(elementType)
	{
		this.writeChar(40);
		this.#startDefinition(elementType, false, true);
		this.write(elementType.isArray() ? "(*)" : "*");
		this.#endDefinition(elementType);
		this.write(") ");
	}

	#writeXstructorPtr(need, klass, name)
	{
		if (need) {
			this.write("(FuMethodPtr) ");
			this.writeName(klass);
			this.writeChar(95);
			this.write(name);
		}
		else
			this.write("NULL");
	}

	static #isHeapAllocated(type)
	{
		let storage;
		return type.id == FuId.STRING_STORAGE_TYPE || type instanceof FuDynamicPtrType || ((storage = type) instanceof FuStorageType && storage.class.id == FuId.MATCH_CLASS);
	}

	static #needToDestructType(type)
	{
		if (GenC.#isHeapAllocated(type))
			return true;
		let storage;
		if ((storage = type) instanceof FuStorageType) {
			switch (storage.class.id) {
			case FuId.LIST_CLASS:
			case FuId.QUEUE_CLASS:
			case FuId.STACK_CLASS:
			case FuId.HASH_SET_CLASS:
			case FuId.SORTED_SET_CLASS:
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.STRING_WRITER_CLASS:
			case FuId.MATCH_CLASS:
			case FuId.LOCK_CLASS:
				return true;
			default:
				return GenC.#needsDestructor(storage.class);
			}
		}
		return false;
	}

	static #needToDestruct(symbol)
	{
		let type = symbol.type;
		let array;
		while ((array = type) instanceof FuArrayStorageType)
			type = array.getElementType();
		return GenC.#needToDestructType(type);
	}

	static #needsDestructor(klass)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let field;
			if ((field = symbol) instanceof FuField && GenC.#needToDestruct(field))
				return true;
		}
		let baseClass;
		return (baseClass = klass.parent) instanceof FuClass && GenC.#needsDestructor(baseClass);
	}

	#writeXstructorPtrs(klass)
	{
		this.#writeXstructorPtr(this.needsConstructor(klass), klass, "Construct");
		this.write(", ");
		this.#writeXstructorPtr(GenC.#needsDestructor(klass), klass, "Destruct");
	}

	#writeListFreeName(id)
	{
		this.write("FuList_Free");
		switch (id) {
		case FuId.NONE:
			this.write("Shared");
			break;
		case FuId.STRING_CLASS:
			this.write("String");
			break;
		case FuId.LIST_CLASS:
			this.write("List");
			break;
		case FuId.QUEUE_CLASS:
			this.write("Queue");
			break;
		case FuId.DICTIONARY_CLASS:
			this.write("HashTable");
			break;
		case FuId.SORTED_DICTIONARY_CLASS:
			this.write("Tree");
			break;
		case FuId.REGEX_CLASS:
			this.write("Regex");
			break;
		case FuId.MATCH_CLASS:
			this.write("Match");
			break;
		default:
			throw new Error();
		}
	}

	#addListFree(id)
	{
		this.#listFrees.add(id);
		this.#writeListFreeName(id);
	}

	#writeListFree(elementType)
	{
		switch (elementType.class.id) {
		case FuId.NONE:
		case FuId.ARRAY_PTR_CLASS:
		case FuId.JSON_ELEMENT_CLASS:
			if (elementType instanceof FuDynamicPtrType) {
				this.#sharedRelease = true;
				this.#addListFree(FuId.NONE);
			}
			else {
				this.write("(GDestroyNotify) ");
				this.writeName(elementType.class);
				this.write("_Destruct");
			}
			break;
		case FuId.STRING_CLASS:
			this.#addListFree(FuId.STRING_CLASS);
			break;
		case FuId.LIST_CLASS:
		case FuId.STACK_CLASS:
			this.#addListFree(FuId.LIST_CLASS);
			break;
		case FuId.QUEUE_CLASS:
			this.#addListFree(FuId.QUEUE_CLASS);
			break;
		case FuId.HASH_SET_CLASS:
		case FuId.DICTIONARY_CLASS:
			this.#addListFree(FuId.DICTIONARY_CLASS);
			break;
		case FuId.SORTED_SET_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
			this.#addListFree(FuId.SORTED_DICTIONARY_CLASS);
			break;
		case FuId.STRING_WRITER_CLASS:
			this.#addListFree(FuId.STRING_WRITER_CLASS);
			break;
		case FuId.REGEX_CLASS:
			this.#addListFree(FuId.REGEX_CLASS);
			break;
		case FuId.MATCH_CLASS:
			this.#addListFree(FuId.MATCH_CLASS);
			break;
		default:
			throw new Error();
		}
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.#sharedMake = true;
		if (parent > FuPriority.MUL)
			this.writeChar(40);
		this.#writeDynamicArrayCast(elementType);
		this.write("FuShared_Make(");
		lengthExpr.accept(this, FuPriority.ARGUMENT);
		this.write(", sizeof(");
		this.writeType(elementType, false);
		this.write("), ");
		if (elementType instanceof FuStringStorageType) {
			this.#ptrConstruct = true;
			this.write("(FuMethodPtr) FuPtr_Construct, ");
			this.#addListFree(FuId.STRING_CLASS);
		}
		else if (elementType instanceof FuStorageType) {
			const storage = elementType;
			this.#writeXstructorPtrs(storage.class);
		}
		else if (elementType instanceof FuDynamicPtrType) {
			const dynamic = elementType;
			this.#ptrConstruct = true;
			this.write("(FuMethodPtr) FuPtr_Construct, ");
			this.#writeListFree(dynamic);
		}
		else
			this.write("NULL, NULL");
		this.writeChar(41);
		if (parent > FuPriority.MUL)
			this.writeChar(41);
	}

	static #getStringSubstringLength(call)
	{
		return call.arguments_[GenC.isUTF8GetString(call) ? 2 : 1];
	}

	#writeStringStorageValue(expr)
	{
		if (expr.isNewString(false))
			expr.accept(this, FuPriority.ARGUMENT);
		else {
			this.include("string.h");
			this.writeCall("strdup", expr);
		}
	}

	writeArrayStorageInit(array, value)
	{
		let literal;
		if (value == null) {
			if (GenC.#isHeapAllocated(array.getStorageType()))
				this.write(" = { NULL }");
		}
		else if ((literal = value) instanceof FuLiteral && literal.isDefaultValue()) {
			this.write(" = { ");
			literal.accept(this, FuPriority.ARGUMENT);
			this.write(" }");
		}
		else
			throw new Error();
	}

	static #isUnique(dynamic)
	{
		return dynamic.unique && dynamic.class.id == FuId.ARRAY_PTR_CLASS && !GenC.#hasDictionaryDestroy(dynamic.getElementType());
	}

	#writeDestructMethodName(klass)
	{
		switch (klass.class.id) {
		case FuId.NONE:
		case FuId.ARRAY_PTR_CLASS:
		case FuId.JSON_ELEMENT_CLASS:
			let dynamic;
			if ((dynamic = klass) instanceof FuDynamicPtrType) {
				if (GenC.#isUnique(dynamic))
					this.write("free");
				else {
					this.#sharedRelease = true;
					this.write("FuShared_Release");
				}
				return false;
			}
			this.writeName(klass.class);
			this.write("_Destruct");
			return true;
		case FuId.STRING_CLASS:
			this.write("free");
			return false;
		case FuId.LIST_CLASS:
		case FuId.STACK_CLASS:
			this.write("g_array_unref");
			return false;
		case FuId.QUEUE_CLASS:
			this.write(GenC.#hasDictionaryDestroy(klass.getElementType()) ? "g_queue_clear_full" : "g_queue_clear");
			return true;
		case FuId.HASH_SET_CLASS:
		case FuId.DICTIONARY_CLASS:
			this.write("g_hash_table_unref");
			return false;
		case FuId.SORTED_SET_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
			this.write("g_tree_unref");
			return false;
		case FuId.STRING_WRITER_CLASS:
			this.write("g_string_free");
			return false;
		case FuId.REGEX_CLASS:
			this.write("g_regex_unref");
			return false;
		case FuId.MATCH_CLASS:
			this.write("g_match_info_unref");
			return false;
		case FuId.LOCK_CLASS:
			this.write("mtx_destroy");
			return true;
		default:
			throw new Error();
		}
	}

	#startDestructCall(klass)
	{
		let addressOf = this.#writeDestructMethodName(klass);
		this.writeChar(40);
		if (addressOf)
			this.writeChar(38);
	}

	static #hasDictionaryDestroy(type)
	{
		return type instanceof FuOwningType || type instanceof FuStringStorageType;
	}

	#writeDictionaryDestroy(type)
	{
		fuswitch0: {
			if (type == null)
				this.write("NULL");
			else if (type instanceof FuStringStorageType || type instanceof FuArrayStorageType)
				this.write("free");
			else if (type instanceof FuOwningType) {
				const owning = type;
				if (owning.class.id != FuId.NONE && owning.class.id != FuId.JSON_ELEMENT_CLASS)
					this.write("(GDestroyNotify) ");
				else if (type instanceof FuStorageType) {
					if (GenC.#needsDestructor(owning.class)) {
						this.write("(GDestroyNotify) ");
						this.writeName(owning.class);
						this.write("_Delete");
					}
					else
						this.write("free");
					break fuswitch0;
				}
				this.#writeDestructMethodName(owning);
			}
			else
				this.write("NULL");
		}
	}

	#writeHashEqual(keyType)
	{
		this.write(keyType instanceof FuStringType ? "g_str_hash, g_str_equal" : "NULL, NULL");
	}

	#writeNewHashTable(keyType, valueType)
	{
		this.write("g_hash_table_new");
		if (GenC.#hasDictionaryDestroy(keyType) || GenC.#hasDictionaryDestroy(valueType)) {
			this.write("_full(");
			this.#writeHashEqual(keyType);
			this.write(", ");
			this.#writeDictionaryDestroy(keyType);
			this.write(", ");
			this.#writeDictionaryDestroy(valueType);
		}
		else {
			this.writeChar(40);
			this.#writeHashEqual(keyType);
		}
		this.writeChar(41);
	}

	#writeNewTree(keyType, valueType)
	{
		if (keyType.id == FuId.STRING_PTR_TYPE && !GenC.#hasDictionaryDestroy(valueType))
			this.write("g_tree_new((GCompareFunc) strcmp");
		else {
			this.write("g_tree_new_full(FuTree_Compare");
			if (keyType instanceof FuIntegerType) {
				this.#treeCompareInteger = true;
				this.write("Integer");
			}
			else if (keyType instanceof FuStringType) {
				this.#treeCompareString = true;
				this.write("String");
			}
			else
				this.notSupported(keyType, keyType.toString());
			this.write(", NULL, ");
			this.#writeDictionaryDestroy(keyType);
			this.write(", ");
			this.#writeDictionaryDestroy(valueType);
		}
		this.writeChar(41);
	}

	writeNew(klass, parent)
	{
		switch (klass.class.id) {
		case FuId.LIST_CLASS:
		case FuId.STACK_CLASS:
			this.write("g_array_new(FALSE, FALSE, sizeof(");
			this.writeType(klass.getElementType(), false);
			this.write("))");
			break;
		case FuId.QUEUE_CLASS:
			this.write("G_QUEUE_INIT");
			break;
		case FuId.HASH_SET_CLASS:
			this.#writeNewHashTable(klass.getElementType(), null);
			break;
		case FuId.SORTED_SET_CLASS:
			this.#writeNewTree(klass.getElementType(), null);
			break;
		case FuId.DICTIONARY_CLASS:
			this.#writeNewHashTable(klass.getKeyType(), klass.getValueType());
			break;
		case FuId.SORTED_DICTIONARY_CLASS:
			this.#writeNewTree(klass.getKeyType(), klass.getValueType());
			break;
		case FuId.STRING_WRITER_CLASS:
			this.write("g_string_new(NULL)");
			break;
		default:
			this.#sharedMake = true;
			if (parent > FuPriority.MUL)
				this.writeChar(40);
			this.writeStaticCastType(klass);
			this.write("FuShared_Make(1, sizeof(");
			this.writeName(klass.class);
			this.write("), ");
			this.#writeXstructorPtrs(klass.class);
			this.writeChar(41);
			if (parent > FuPriority.MUL)
				this.writeChar(41);
			break;
		}
	}

	static #isCollection(klass)
	{
		switch (klass.id) {
		case FuId.LIST_CLASS:
		case FuId.QUEUE_CLASS:
		case FuId.STACK_CLASS:
		case FuId.HASH_SET_CLASS:
		case FuId.SORTED_SET_CLASS:
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
		case FuId.STRING_WRITER_CLASS:
			return true;
		default:
			return false;
		}
	}

	writeStorageInit(def)
	{
		if (GenC.#isCollection(def.type.asClassType().class))
			super.writeStorageInit(def);
	}

	writeVarInit(def)
	{
		if (def.value == null && GenC.#isHeapAllocated(def.type))
			this.write(" = NULL");
		else
			super.writeVarInit(def);
	}

	#writeAssignTemporary(type, expr)
	{
		this.write(" = ");
		if (expr != null)
			this.writeCoerced(type, expr, FuPriority.ARGUMENT);
		else
			this.writeNewStorage(type);
	}

	#writeCTemporary(type, expr)
	{
		this.ensureChildBlock();
		let storage;
		let assign = expr != null || ((storage = type) instanceof FuStorageType && GenC.#isCollection(storage.class));
		let id = this.currentTemporaries.indexOf(type);
		if (id < 0) {
			id = this.currentTemporaries.length;
			this.#startDefinition(type, false, true);
			this.writeTemporaryName(id);
			this.#endDefinition(type);
			if (assign)
				this.#writeAssignTemporary(type, expr);
			this.writeCharLine(59);
			this.currentTemporaries.push(expr);
		}
		else if (assign) {
			this.writeTemporaryName(id);
			this.#writeAssignTemporary(type, expr);
			this.writeCharLine(59);
			this.currentTemporaries[id] = expr;
		}
		return id;
	}

	static #needsOwningTemporary(expr)
	{
		let call;
		let new_;
		return expr.isNewString(false) || ((call = expr) instanceof FuCallExpr && expr.type instanceof FuOwningType && call.method.symbol.id != FuId.LIST_LAST) || ((new_ = expr) instanceof FuPrefixExpr && new_.op == FuToken.NEW);
	}

	writeOwningTemporary(expr)
	{
		if (GenC.#needsOwningTemporary(expr))
			this.#writeCTemporary(expr.type, expr);
	}

	writeTemporariesNotSubstring(expr)
	{
		this.writeTemporaries(expr);
		if (GenC.isStringSubstring(expr) == null)
			this.writeOwningTemporary(expr);
	}

	writeArgTemporary(method, param, arg)
	{
		if (param.type instanceof FuOwningType || param.type.id == FuId.TYPE_PARAM0_NOT_FINAL)
			return;
		if (arg instanceof FuInterpolatedString) {
			switch (method.id) {
			case FuId.TEXT_WRITER_WRITE:
			case FuId.TEXT_WRITER_WRITE_LINE:
			case FuId.CONSOLE_WRITE:
			case FuId.CONSOLE_WRITE_LINE:
				return;
			default:
				break;
			}
		}
		this.writeOwningTemporary(arg);
	}

	#hasTemporariesToDestruct()
	{
		return this.currentTemporaries.some(temp => !(temp instanceof FuType));
	}

	cleanupTemporary(i, temp)
	{
		let dynamicObjectLiteral;
		if (!GenC.#needToDestructType(temp.type) || ((dynamicObjectLiteral = temp) instanceof FuPrefixExpr && dynamicObjectLiteral.inner instanceof FuAggregateInitializer))
			return;
		this.#startDestructCall(temp.type.asClassType());
		this.writeTemporaryName(i);
		this.writeLine(");");
	}

	writeVar(def)
	{
		super.writeVar(def);
		if (GenC.#needToDestruct(def)) {
			let local = def;
			this.#varsToDestruct.push(local);
		}
	}

	#writeNumberToGPointerCast(type, expr)
	{
		switch (type.id) {
		case FuId.N_INT_TYPE:
		case FuId.LONG_TYPE:
			this.writeCall("GSIZE_TO_POINTER", expr);
			break;
		case FuId.FLOAT_TYPE:
		case FuId.DOUBLE_TYPE:
			this.write("(union { ");
			this.write(type.name);
			this.write(" f; gpointer p; }) { ");
			expr.accept(this, FuPriority.ARGUMENT);
			this.write(" }.p");
			break;
		default:
			console.assert(type instanceof FuIntegerType || type instanceof FuEnum);
			this.writeCall("GINT_TO_POINTER", expr);
			break;
		}
	}

	#writeGPointerCast(type, expr)
	{
		if (type instanceof FuNumericType || type instanceof FuEnum)
			this.#writeNumberToGPointerCast(type, expr);
		else if (type.id == FuId.STRING_PTR_TYPE && expr.type.id == FuId.STRING_PTR_TYPE) {
			this.write("(gpointer) ");
			expr.accept(this, FuPriority.PRIMARY);
		}
		else
			this.writeCoerced(type, expr, FuPriority.ARGUMENT);
	}

	#writeAddressOf(expr)
	{
		this.writeChar(38);
		expr.accept(this, FuPriority.PRIMARY);
	}

	#writeGPointerToInt(type)
	{
		this.write(type.id == FuId.N_INT_TYPE ? "GPOINTER_TO_SIZE(" : "GPOINTER_TO_INT(");
	}

	#writeGPointerToFloating(type)
	{
		this.write("(union { gpointer p; ");
		this.write(type.name);
		this.write(" f; }) { ");
	}

	#writeUnstorage(obj)
	{
		if (obj.type instanceof FuStorageType)
			this.#writeAddressOf(obj);
		else
			obj.accept(this, FuPriority.ARGUMENT);
	}

	#writeQueueGet(function_, obj, parent)
	{
		let elementType = obj.type.asClassType().getElementType();
		let parenthesis;
		if (parent == FuPriority.STATEMENT)
			parenthesis = false;
		else if (elementType instanceof FuIntegerType && elementType.id != FuId.LONG_TYPE) {
			this.#writeGPointerToInt(elementType);
			parenthesis = true;
		}
		else if (elementType instanceof FuFloatingType) {
			this.#writeGPointerToFloating(elementType);
			parenthesis = true;
		}
		else {
			parenthesis = parent > FuPriority.MUL;
			if (parenthesis)
				this.writeChar(40);
			this.writeStaticCastType(elementType);
		}
		this.write(function_);
		this.writeChar(40);
		this.#writeUnstorage(obj);
		this.writeChar(41);
		if (parenthesis) {
			if (elementType instanceof FuFloatingType)
				this.write(" }.f");
			else
				this.writeChar(41);
		}
	}

	#startDictionaryLookup(function_, obj, key)
	{
		this.write(function_);
		this.writeChar(40);
		obj.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		let type = obj.type.asClassType().getKeyType();
		if (type instanceof FuNumericType || type instanceof FuEnum)
			this.#writeNumberToGPointerCast(type, key);
		else if (key.type instanceof FuStorageType)
			this.#writeAddressOf(key);
		else
			key.accept(this, FuPriority.ARGUMENT);
	}

	#startDictionaryInsert(dict, key)
	{
		let type = dict.type;
		this.write(type.class.id == FuId.SORTED_DICTIONARY_CLASS ? "g_tree_insert(" : "g_hash_table_insert(");
		dict.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		this.#writeGPointerCast(type.getKeyType(), key);
		this.write(", ");
	}

	writeAssign(expr, parent)
	{
		let indexing;
		let dict;
		if ((indexing = expr.left) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET && (dict = indexing.left.type) instanceof FuClassType && dict.class.typeParameterCount == 2) {
			this.#startDictionaryInsert(indexing.left, indexing.right);
			this.#writeGPointerCast(dict.getValueType(), expr.right);
			this.writeChar(41);
		}
		else if (expr.left.type.id == FuId.STRING_STORAGE_TYPE) {
			let length = GenC.isTrimSubstring(expr);
			if (length != null && parent == FuPriority.STATEMENT) {
				this.writeIndexing(expr.left, length);
				this.write(" = '\\0'");
			}
			else {
				this.#stringAssign = true;
				this.write("FuString_Assign(&");
				expr.left.accept(this, FuPriority.PRIMARY);
				this.write(", ");
				this.#writeStringStorageValue(expr.right);
				this.writeChar(41);
			}
		}
		else {
			let dynamic;
			if ((dynamic = expr.left.type) instanceof FuDynamicPtrType) {
				if (dynamic.class.id == FuId.REGEX_CLASS) {
					super.writeAssign(expr, parent);
				}
				else if (GenC.#isUnique(dynamic)) {
					this.ensureChildBlock();
					this.write("free(");
					expr.left.accept(this, FuPriority.ARGUMENT);
					this.writeLine(");");
					super.writeAssign(expr, parent);
				}
				else {
					this.#sharedAssign = true;
					this.write("FuShared_Assign((void **) &");
					expr.left.accept(this, FuPriority.PRIMARY);
					this.write(", ");
					if (expr.right instanceof FuSymbolReference) {
						this.#sharedAddRef = true;
						this.writeCall("FuShared_AddRef", expr.right);
					}
					else
						expr.right.accept(this, FuPriority.ARGUMENT);
					this.writeChar(41);
				}
			}
			else
				super.writeAssign(expr, parent);
		}
	}

	static #getThrowingMethod(expr)
	{
		let binary;
		if ((binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.ASSIGN)
			return GenC.#getThrowingMethod(binary.right);
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			let method = call.method.symbol;
			return method.throws.length > 0 ? method : null;
		}
		else
			return null;
	}

	static #hasListDestroy(type)
	{
		let list;
		return (list = type) instanceof FuStorageType && (list.class.id == FuId.LIST_CLASS || list.class.id == FuId.STACK_CLASS) && GenC.#needToDestructType(list.getElementType());
	}

	hasInitCode(def)
	{
		if (def.isAssignableStorage())
			return false;
		let storage;
		return (def instanceof FuField && (def.value != null || GenC.#isHeapAllocated(def.type.getStorageType()))) || (def.value != null && GenC.#getThrowingMethod(def.value) != null) || ((storage = def.type.getStorageType()) instanceof FuStorageType && (GenC.#isCollection(storage.class) || storage.class.id == FuId.LOCK_CLASS || this.needsConstructor(storage.class))) || GenC.#hasListDestroy(def.type) || super.hasInitCode(def);
	}

	#startForwardThrow(throwingMethod)
	{
		this.write("if (");
		switch (throwingMethod.type.id) {
		case FuId.FLOAT_TYPE:
		case FuId.DOUBLE_TYPE:
			this.includeMath();
			this.write("isnan(");
			return FuPriority.ARGUMENT;
		case FuId.VOID_TYPE:
			this.writeChar(33);
			return FuPriority.PRIMARY;
		default:
			return FuPriority.EQUALITY;
		}
	}

	#writeDestruct(symbol)
	{
		if (!GenC.#needToDestruct(symbol))
			return;
		this.ensureChildBlock();
		let type = symbol.type;
		let nesting = 0;
		let array;
		while ((array = type) instanceof FuArrayStorageType) {
			this.includeStdDef();
			this.write("for (ptrdiff_t _i");
			this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
			this.write(" = ");
			this.visitLiteralLong(BigInt(array.length - 1), FuPriority.ARGUMENT);
			this.write("; _i");
			this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
			this.write(" >= 0; _i");
			this.visitLiteralLong(BigInt(nesting), FuPriority.PRIMARY);
			this.writeLine("--)");
			this.indent++;
			nesting++;
			type = array.getElementType();
		}
		let klass = type;
		this.#startDestructCall(klass);
		this.writeLocalName(symbol, FuPriority.PRIMARY);
		for (let i = 0; i < nesting; i++) {
			this.write("[_i");
			this.visitLiteralLong(BigInt(i), FuPriority.PRIMARY);
			this.writeChar(93);
		}
		if (klass.class.id == FuId.QUEUE_CLASS && GenC.#hasDictionaryDestroy(klass.getElementType())) {
			this.write(", ");
			this.#writeDictionaryDestroy(klass.getElementType());
		}
		else if (klass.class.id == FuId.STRING_WRITER_CLASS)
			this.write(", TRUE");
		this.writeLine(");");
		this.indent -= nesting;
	}

	#writeDestructAll(exceptVar = null)
	{
		for (let i = this.#varsToDestruct.length; --i >= 0;) {
			let def = this.#varsToDestruct[i];
			if (def != exceptVar)
				this.#writeDestruct(def);
		}
	}

	#writeRangeThrowReturnValue(range)
	{
		this.visitLiteralLong(BigInt(range.min - 1), FuPriority.EQUALITY);
	}

	#writeThrowReturnValue(method, include)
	{
		switch (method.type.id) {
		case FuId.VOID_TYPE:
			this.write(method.id == FuId.MAIN ? "1" : "false");
			break;
		case FuId.FLOAT_TYPE:
		case FuId.DOUBLE_TYPE:
			if (include)
				this.includeMath();
			this.write("NAN");
			break;
		default:
			let range;
			if ((range = method.type) instanceof FuRangeType)
				this.#writeRangeThrowReturnValue(range);
			else
				this.write("NULL");
			break;
		}
	}

	#writeThrow()
	{
		this.#writeDestructAll();
		this.write("return ");
		this.#writeThrowReturnValue(this.currentMethod, true);
		this.writeCharLine(59);
	}

	#endForwardThrow(throwingMethod)
	{
		switch (throwingMethod.type.id) {
		case FuId.FLOAT_TYPE:
		case FuId.DOUBLE_TYPE:
			this.writeChar(41);
			break;
		case FuId.VOID_TYPE:
			break;
		default:
			this.write(" == ");
			let range;
			if ((range = throwingMethod.type) instanceof FuRangeType)
				this.#writeRangeThrowReturnValue(range);
			else
				this.visitLiteralNull();
			break;
		}
		this.writeChar(41);
		if (this.#varsToDestruct.length > 0) {
			this.writeChar(32);
			this.openBlock();
			this.#writeThrow();
			this.closeBlock();
		}
		else {
			this.writeNewLine();
			this.indent++;
			this.#writeThrow();
			this.indent--;
		}
	}

	writeInitCode(def)
	{
		if (!this.hasInitCode(def))
			return;
		let type = def.type;
		let nesting = 0;
		let array;
		while ((array = type) instanceof FuArrayStorageType) {
			this.openLoop("size_t", nesting++, array.length);
			type = array.getElementType();
		}
		let lok;
		if ((lok = type) instanceof FuStorageType && lok.class.id == FuId.LOCK_CLASS) {
			this.write("mtx_init(&");
			this.writeArrayElement(def, nesting);
			this.writeLine(", mtx_plain | mtx_recursive);");
		}
		else {
			let storage;
			if ((storage = type) instanceof FuStorageType && this.needsConstructor(storage.class)) {
				this.writeName(storage.class);
				this.write("_Construct(&");
				this.writeArrayElement(def, nesting);
				this.writeLine(");");
			}
			else {
				if (def instanceof FuField) {
					this.writeArrayElement(def, nesting);
					if (nesting > 0) {
						this.write(" = ");
						if (GenC.#isHeapAllocated(type))
							this.write("NULL");
						else
							def.value.accept(this, FuPriority.ARGUMENT);
					}
					else
						this.writeVarInit(def);
					this.writeCharLine(59);
				}
				if (def.value != null) {
					let throwingMethod = GenC.#getThrowingMethod(def.value);
					if (throwingMethod != null) {
						this.#startForwardThrow(throwingMethod);
						this.writeArrayElement(def, nesting);
						this.#endForwardThrow(throwingMethod);
					}
				}
			}
		}
		if (GenC.#hasListDestroy(type)) {
			this.write("g_array_set_clear_func(");
			this.writeArrayElement(def, nesting);
			this.write(", ");
			this.#writeListFree(type.asClassType().getElementType().asClassType());
			this.writeLine(");");
		}
		while (--nesting >= 0)
			this.closeBlock();
		super.writeInitCode(def);
	}

	#writeMemberAccess(leftType, symbolClass)
	{
		if (leftType instanceof FuStorageType)
			this.writeChar(46);
		else
			this.write("->");
		for (let klass = leftType.asClassType().class; klass != symbolClass; klass = klass.parent)
			this.write("base.");
	}

	writeMemberOp(left, symbol)
	{
		this.#writeMemberAccess(left.type, symbol.symbol.parent);
	}

	writeArrayPtr(expr, parent)
	{
		let list;
		if ((list = expr.type) instanceof FuClassType && list.class.id == FuId.LIST_CLASS) {
			this.writeChar(40);
			this.writeType(list.getElementType(), false);
			this.write(" *) ");
			this.writePostfix(expr, "->data");
		}
		else
			expr.accept(this, parent);
	}

	writeCoercedInternal(type, expr, parent)
	{
		let klass;
		if (type instanceof FuDynamicPtrType) {
			const dynamic = type;
			let prefix;
			if (GenC.#isUnique(dynamic) && (prefix = expr) instanceof FuPrefixExpr) {
				console.assert(prefix.op == FuToken.NEW);
				let newClass = prefix.type;
				this.#writeDynamicArrayCast(newClass.getElementType());
				this.write("malloc(");
				prefix.inner.accept(this, FuPriority.MUL);
				this.write(" * sizeof(");
				this.writeType(newClass.getElementType(), false);
				this.write("))");
			}
			else if (expr instanceof FuSymbolReference && parent != FuPriority.EQUALITY) {
				if (dynamic.class.id == FuId.ARRAY_PTR_CLASS)
					this.#writeDynamicArrayCast(dynamic.getElementType());
				else {
					this.writeChar(40);
					this.writeName(dynamic.class);
					this.write(" *) ");
				}
				this.#sharedAddRef = true;
				this.writeCall("FuShared_AddRef", expr);
			}
			else if (dynamic.class.id != FuId.ARRAY_PTR_CLASS)
				this.#writeClassPtr(dynamic.class, expr, parent);
			else
				super.writeCoercedInternal(type, expr, parent);
		}
		else if ((klass = type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS && klass.class.id != FuId.ARRAY_PTR_CLASS && !(klass instanceof FuStorageType)) {
			if (klass.class.id == FuId.QUEUE_CLASS && expr.type instanceof FuStorageType)
				this.#writeAddressOf(expr);
			else
				this.#writeClassPtr(klass.class, expr, parent);
		}
		else {
			if (type.id == FuId.STRING_STORAGE_TYPE)
				this.#writeStringStorageValue(expr);
			else if (expr.type.id == FuId.STRING_STORAGE_TYPE)
				expr.accept(this, parent);
			else
				super.writeCoercedInternal(type, expr, parent);
		}
	}

	writeSubstringEqual(call, literal, parent, not)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		this.include("string.h");
		this.write("memcmp(");
		this.#writeStringPtrAdd(call, false);
		this.write(", ");
		this.visitLiteralString(literal);
		this.write(", ");
		this.visitLiteralLong(BigInt(literal.length), FuPriority.ARGUMENT);
		this.writeChar(41);
		this.write(GenC.getEqOp(not));
		this.writeChar(48);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeStrCmpArguments(left, right)
	{
		this.writeChar(40);
		this.writeExprOrSwitchValue(left == null, left, FuPriority.ARGUMENT);
		this.write(", ");
		right.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	writeEqualStringInternal(left, right, parent, not)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		this.include("string.h");
		this.write("strcmp");
		this.writeStrCmpArguments(left, right);
		this.write(GenC.getEqOp(not));
		this.writeChar(48);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeEqual(left, right, parent, not)
	{
		if ((left == null || left.type instanceof FuStringType) && right.type instanceof FuStringType) {
			if (left != null) {
				let call = GenC.isStringSubstring(left);
				let literal;
				if (call != null && (literal = right) instanceof FuLiteralString) {
					let lengthExpr = GenC.#getStringSubstringLength(call);
					let rightLength = literal.getAsciiLength();
					if (rightLength >= 0) {
						let rightValue = literal.value;
						let leftLength;
						if ((leftLength = lengthExpr) instanceof FuLiteralLong) {
							if (leftLength.value != rightLength)
								this.notYet(left, "String comparison with unmatched length");
							this.writeSubstringEqual(call, rightValue, parent, not);
						}
						else if (not) {
							if (parent > FuPriority.COND_OR)
								this.writeChar(40);
							lengthExpr.accept(this, FuPriority.EQUALITY);
							this.write(" != ");
							this.visitLiteralLong(BigInt(rightLength), FuPriority.EQUALITY);
							if (rightLength > 0) {
								this.write(" || ");
								this.writeSubstringEqual(call, rightValue, FuPriority.COND_OR, true);
							}
							if (parent > FuPriority.COND_OR)
								this.writeChar(41);
						}
						else {
							if (parent > FuPriority.COND_AND || parent == FuPriority.COND_OR)
								this.writeChar(40);
							lengthExpr.accept(this, FuPriority.EQUALITY);
							this.write(" == ");
							this.visitLiteralLong(BigInt(rightLength), FuPriority.EQUALITY);
							if (rightLength > 0) {
								this.write(" && ");
								this.writeSubstringEqual(call, rightValue, FuPriority.COND_AND, false);
							}
							if (parent > FuPriority.COND_AND || parent == FuPriority.COND_OR)
								this.writeChar(41);
						}
						return;
					}
				}
			}
			this.writeEqualStringInternal(left, right, parent, not);
		}
		else
			super.writeEqual(left, right, parent, not);
	}

	writeStringLength(expr)
	{
		this.includeStdDef();
		this.include("string.h");
		this.writeCall("(ptrdiff_t) strlen", expr);
	}

	#writeStringMethod(name, obj, args)
	{
		this.include("string.h");
		this.write("FuString_");
		this.writeCall(name, obj, args[0], args.length == 2 ? args[1] : null);
	}

	#writeSizeofCompare(elementType)
	{
		this.write(", sizeof(");
		let typeId = elementType.id;
		this.writeNumericType(typeId);
		this.write("), FuCompare_");
		this.writeNumericType(typeId);
		this.writeChar(41);
		this.#compares.add(typeId);
	}

	writeArrayFill(obj, args)
	{
		this.write("for (");
		this.write(args.length != 1 && this.getTypeId(args[2].type, true) == FuId.INT_TYPE ? "int" : "size_t");
		this.write(" _i = 0; _i < ");
		if (args.length == 1)
			this.writeArrayStorageLength(obj, FuPriority.REL);
		else
			args[2].accept(this, FuPriority.REL);
		this.writeLine("; _i++)");
		this.writeChar(9);
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(91);
		if (args.length > 1)
			this.startAdd(args[1]);
		this.write("_i] = ");
		args[0].accept(this, FuPriority.ARGUMENT);
	}

	#writeListAddInsert(obj, insert, function_, args)
	{
		let elementType = obj.type.asClassType().getElementType();
		let id = this.#writeCTemporary(elementType, elementType.isFinal() ? null : args.at(-1));
		let storage;
		if ((storage = elementType) instanceof FuStorageType && this.needsConstructor(storage.class)) {
			this.writeName(storage.class);
			this.write("_Construct(&futemp");
			this.visitLiteralLong(BigInt(id), FuPriority.PRIMARY);
			this.writeLine(");");
		}
		this.write(function_);
		this.writeChar(40);
		obj.accept(this, FuPriority.ARGUMENT);
		if (insert) {
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
		}
		this.write(", futemp");
		this.visitLiteralLong(BigInt(id), FuPriority.PRIMARY);
		this.writeChar(41);
		this.currentTemporaries[id] = elementType;
	}

	#writeArgsAndRightParenthesis(method, args)
	{
		let i = 0;
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			if (i > 0 || method.callType != FuCallType.STATIC)
				this.write(", ");
			if (i >= args.length)
				param.value.accept(this, FuPriority.ARGUMENT);
			else
				this.writeCoerced(param.type, args[i], FuPriority.ARGUMENT);
			i++;
		}
		this.writeChar(41);
	}

	#writeCRegexOptions(args)
	{
		if (!this.writeRegexOptions(args, "", " | ", "", "G_REGEX_CASELESS", "G_REGEX_MULTILINE", "G_REGEX_DOTALL"))
			this.writeChar(48);
	}

	writePrintfNotInterpolated(args, newLine)
	{
		this.write("\"%");
		{
			const fuSwitchValue = args[0].type;
			if (fuSwitchValue instanceof FuIntegerType) {
				const intType = args[0].type;
				this.#writePrintfIntPrefix(intType.id);
				this.writeChar(100);
			}
			else if (fuSwitchValue instanceof FuFloatingType)
				this.writeChar(103);
			else
				this.writeChar(115);
		}
		if (newLine)
			this.write("\\n");
		this.write("\", ");
		this.writeInterpolatedStringArgBase(args[0]);
		this.writeChar(41);
	}

	#writeTextWriterWrite(obj, args, newLine)
	{
		if (args.length == 0) {
			if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS) {
				this.write("g_string_append_c(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", '\\n'");
			}
			else {
				this.write("putc('\\n', ");
				obj.accept(this, FuPriority.ARGUMENT);
			}
			this.writeChar(41);
		}
		else {
			let interpolated;
			if ((interpolated = args[0]) instanceof FuInterpolatedString) {
				this.write(obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS ? "g_string_append_printf(" : "fprintf(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.writePrintf(interpolated, newLine);
			}
			else if (args[0].type instanceof FuNumericType) {
				this.write(obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS ? "g_string_append_printf(" : "fprintf(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.writePrintfNotInterpolated(args, newLine);
			}
			else if (!newLine) {
				if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS)
					this.writeCall("g_string_append", obj, args[0]);
				else
					this.writeCall("fputs", args[0], obj);
			}
			else {
				let literal;
				if ((literal = args[0]) instanceof FuLiteralString) {
					if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS) {
						this.write("g_string_append(");
						obj.accept(this, FuPriority.ARGUMENT);
						this.write(", ");
						this.writeStringLiteralWithNewLine(literal.value);
					}
					else {
						this.write("fputs(");
						this.writeStringLiteralWithNewLine(literal.value);
						this.write(", ");
						obj.accept(this, FuPriority.ARGUMENT);
					}
					this.writeChar(41);
				}
				else {
					this.write(obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS ? "g_string_append_printf(" : "fprintf(");
					obj.accept(this, FuPriority.ARGUMENT);
					this.write(", \"%s\\n\", ");
					args[0].accept(this, FuPriority.ARGUMENT);
					this.writeChar(41);
				}
			}
		}
	}

	#writeConsoleWrite(args, newLine)
	{
		this.include("stdio.h");
		if (args.length == 0)
			this.write("putchar('\\n')");
		else {
			let interpolated;
			if ((interpolated = args[0]) instanceof FuInterpolatedString) {
				this.write("printf(");
				this.writePrintf(interpolated, newLine);
			}
			else if (args[0].type instanceof FuNumericType) {
				this.write("printf(");
				this.writePrintfNotInterpolated(args, newLine);
			}
			else if (!newLine) {
				this.write("fputs(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", stdout)");
			}
			else
				this.writeCall("puts", args[0]);
		}
	}

	static #getVtblStructClass(klass)
	{
		while (!klass.addsVirtualMethods()) {
			let baseClass = klass.parent;
			klass = baseClass;
		}
		return klass;
	}

	static #getVtblPtrClass(klass)
	{
		for (let result = null;;) {
			if (klass.addsVirtualMethods())
				result = klass;
			let baseClass;
			if (!((baseClass = klass.parent) instanceof FuClass))
				return result;
			klass = baseClass;
		}
	}

	writeCCall(obj, method, args)
	{
		let klass = this.currentClass;
		let declaringClass = method.parent;
		if (GenC.isReferenceTo(obj, FuId.BASE_PTR)) {
			this.writeName(method);
			this.write("(&self->base");
			this.#writeUpcast(declaringClass, klass.parent);
		}
		else {
			if (method.isAbstractVirtualOrOverride()) {
				let definingClass = declaringClass;
				if (method.callType == FuCallType.OVERRIDE) {
					let declaringClass1 = method.getDeclaringMethod().parent;
					declaringClass = declaringClass1;
				}
				if (obj != null)
					klass = obj.type.asClassType().class;
				let ptrClass = GenC.#getVtblPtrClass(klass);
				let structClass = GenC.#getVtblStructClass(definingClass);
				if (structClass != ptrClass) {
					this.write("((const ");
					this.writeName(structClass);
					this.write("Vtbl *) ");
				}
				if (obj != null) {
					obj.accept(this, FuPriority.PRIMARY);
					this.#writeMemberAccess(obj.type, ptrClass);
				}
				else
					this.#writeSelfForField(ptrClass);
				this.write("vtbl");
				if (structClass != ptrClass)
					this.writeChar(41);
				this.write("->");
				this.writeCamelCase(method.name);
			}
			else
				this.writeName(method);
			this.writeChar(40);
			if (method.callType != FuCallType.STATIC) {
				if (obj != null)
					this.#writeClassPtr(declaringClass, obj, FuPriority.ARGUMENT);
				else if (klass == declaringClass)
					this.write("self");
				else {
					this.write("&self->base");
					this.#writeUpcast(declaringClass, klass.parent);
				}
			}
		}
		this.#writeArgsAndRightParenthesis(method, args);
	}

	#writeTryParse(prefix, obj, args)
	{
		this.includeStdBool();
		this.include("errno.h");
		this.write(prefix);
		this.write("_TryParse(&");
		obj.accept(this, FuPriority.PRIMARY);
		this.write(", ");
		args[0].accept(this, FuPriority.ARGUMENT);
		if (obj.type instanceof FuIntegerType)
			this.writeTryParseRadix(args);
		this.writeChar(41);
	}

	writeStringSubstringStart(obj, args, parent)
	{
		console.assert(args.length == 1);
		if (parent > FuPriority.ADD)
			this.writeChar(40);
		this.writeAdd(obj, args[0]);
		if (parent > FuPriority.ADD)
			this.writeChar(41);
	}

	#startArrayContains(obj)
	{
		this.write("FuArray_Contains_");
		let typeId = obj.type.asClassType().getElementType().id;
		switch (typeId) {
		case FuId.NONE:
			this.write("object((const void * const *) ");
			break;
		case FuId.STRING_PTR_TYPE:
		case FuId.STRING_STORAGE_TYPE:
			typeId = FuId.STRING_PTR_TYPE;
			this.include("string.h");
			this.write("string((const char * const *) ");
			break;
		default:
			this.writeNumericType(typeId);
			this.write("((const ");
			this.writeNumericType(typeId);
			this.write(" *) ");
			break;
		}
		this.#contains.add(typeId);
	}

	#startArrayIndexing(obj, elementType)
	{
		this.write("g_array_index(");
		obj.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		this.writeType(elementType, false);
		this.write(", ");
	}

	#writeCMathFloating(function_, args)
	{
		this.includeMath();
		this.writeLowercase(function_);
		if (!args.some(arg => arg.type.id == FuId.DOUBLE_TYPE))
			this.writeChar(102);
		this.writeInParentheses(args);
	}

	#writeMathClampMaxMin(type, method, args)
	{
		switch (type.id) {
		case FuId.INT_TYPE:
			this.#intFunctions.add(method.id);
			this.write("FuInt_");
			break;
		case FuId.N_INT_TYPE:
			this.#nIntFunctions.add(method.id);
			this.write("FuNInt_");
			break;
		case FuId.LONG_TYPE:
			this.#longFunctions.add(method.id);
			this.write("FuLong_");
			break;
		default:
			return true;
		}
		this.write(method.name);
		this.writeInParentheses(args);
		return false;
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
			this.writeCCall(obj, method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeStaticCast(type, args[0]);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			obj.accept(this, parent);
			break;
		case FuId.INT_TRY_PARSE:
			this.include("limits.h");
			this.#intFunctions.add(FuId.INT_TRY_PARSE);
			this.#writeTryParse("FuInt", obj, args);
			break;
		case FuId.N_INT_TRY_PARSE:
			this.include("limits.h");
			this.#nIntFunctions.add(FuId.INT_TRY_PARSE);
			this.#writeTryParse("FuNInt", obj, args);
			break;
		case FuId.LONG_TRY_PARSE:
			this.#longFunctions.add(FuId.INT_TRY_PARSE);
			this.#writeTryParse("FuLong", obj, args);
			break;
		case FuId.FLOAT_TRY_PARSE:
			this.#floatTryParse = true;
			this.#writeTryParse("FuFloat", obj, args);
			break;
		case FuId.DOUBLE_TRY_PARSE:
			this.#doubleTryParse = true;
			this.#writeTryParse("FuDouble", obj, args);
			break;
		case FuId.STRING_CONTAINS:
			this.include("string.h");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			let c = this.getOneAscii(args[0]);
			if (c >= 0) {
				this.write("strchr(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.visitLiteralChar(c);
				this.writeChar(41);
			}
			else
				this.writeCall("strstr", obj, args[0]);
			this.write(" != NULL");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.STRING_ENDS_WITH:
			this.#stringEndsWith = true;
			this.#writeStringMethod("EndsWith", obj, args);
			break;
		case FuId.STRING_INDEX_OF:
			this.#stringIndexOf = true;
			this.includeStdDef();
			if (args.length == 1) {
				this.include("string.h");
				this.write("FuString_IndexOf(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", 0)");
			}
			else
				this.#writeStringMethod("IndexOf", obj, args);
			break;
		case FuId.STRING_LAST_INDEX_OF:
			this.#stringLastIndexOf = true;
			this.includeStdDef();
			this.#writeStringMethod("LastIndexOf", obj, args);
			break;
		case FuId.STRING_REPLACE:
			this.include("string.h");
			this.#stringAppend = true;
			this.#stringReplace = true;
			this.writeCall("FuString_Replace", obj, args[0], args[1]);
			break;
		case FuId.STRING_STARTS_WITH:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			let c2 = this.getOneAscii(args[0]);
			if (c2 >= 0) {
				this.writePostfix(obj, "[0] == ");
				this.visitLiteralChar(c2);
			}
			else {
				this.include("string.h");
				this.write("strncmp(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", strlen(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(")) == 0");
			}
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.STRING_SUBSTRING:
			if (args.length == 1)
				this.writeStringSubstringStart(obj, args, parent);
			else {
				this.include("string.h");
				this.#stringSubstring = true;
				this.write("FuString_Substring(");
				this.writeArrayPtrAdd(obj, args[0]);
				this.write(", ");
				args[1].accept(this, FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			break;
		case FuId.STRING_TO_LOWER:
			this.#writeGlib("g_utf8_strdown(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", -1)");
			break;
		case FuId.STRING_TO_UPPER:
			this.#writeGlib("g_utf8_strup(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", -1)");
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
		case FuId.ARRAY_BINARY_SEARCH_PART:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.write("(const ");
			let elementType = obj.type.asClassType().getElementType();
			this.writeType(elementType, false);
			this.write(" *) bsearch(&");
			args[0].accept(this, FuPriority.PRIMARY);
			this.write(", ");
			if (args.length == 1)
				this.writeArrayPtr(obj, FuPriority.ARGUMENT);
			else
				this.writeArrayPtrAdd(obj, args[1]);
			this.write(", ");
			if (args.length == 1)
				this.writeArrayStorageLength(obj, FuPriority.ARGUMENT);
			else
				args[2].accept(this, FuPriority.ARGUMENT);
			this.#writeSizeofCompare(elementType);
			this.write(" - ");
			this.writeArrayPtr(obj, FuPriority.MUL);
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.ARRAY_CONTAINS:
			this.#startArrayContains(obj);
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeArrayStorageLength(obj, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeUnstorage(args[0]);
			this.writeChar(41);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			this.include("string.h");
			let elementType2 = obj.type.asClassType().getElementType();
			if (GenC.#isHeapAllocated(elementType2))
				this.notYet(obj, "CopyTo for this type");
			this.write("memcpy(");
			this.writeArrayPtrAdd(args[1], args[2]);
			this.write(", ");
			this.writeArrayPtrAdd(obj, args[0]);
			this.write(", ");
			if (elementType2.id == FuId.S_BYTE_RANGE || elementType2.id == FuId.BYTE_RANGE)
				args[3].accept(this, FuPriority.ARGUMENT);
			else {
				args[3].accept(this, FuPriority.MUL);
				this.write(" * sizeof(");
				this.writeType(elementType2, false);
				this.writeChar(41);
			}
			this.writeChar(41);
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			let literal;
			if ((literal = args[0]) instanceof FuLiteral && literal.isDefaultValue()) {
				this.include("string.h");
				this.write("memset(");
				if (args.length == 1) {
					obj.accept(this, FuPriority.ARGUMENT);
					this.write(", 0, sizeof(");
					obj.accept(this, FuPriority.ARGUMENT);
					this.writeChar(41);
				}
				else {
					this.writeArrayPtrAdd(obj, args[1]);
					this.write(", 0, ");
					args[2].accept(this, FuPriority.MUL);
					this.write(" * sizeof(");
					this.writeType(obj.type.asClassType().getElementType(), false);
					this.writeChar(41);
				}
				this.writeChar(41);
			}
			else
				this.writeArrayFill(obj, args);
			break;
		case FuId.ARRAY_SORT_ALL:
			this.write("qsort(");
			this.writeArrayPtr(obj, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeArrayStorageLength(obj, FuPriority.ARGUMENT);
			this.#writeSizeofCompare(obj.type.asClassType().getElementType());
			break;
		case FuId.ARRAY_SORT_PART:
		case FuId.LIST_SORT_PART:
			this.write("qsort(");
			this.writeArrayPtrAdd(obj, args[0]);
			this.write(", ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.#writeSizeofCompare(obj.type.asClassType().getElementType());
			break;
		case FuId.LIST_ADD:
		case FuId.STACK_PUSH:
			let storage;
			if ((storage = obj.type.asClassType().getElementType()) instanceof FuStorageType && (storage.class.id == FuId.ARRAY_STORAGE_CLASS || (storage.class.id == FuId.NONE && !this.needsConstructor(storage.class)))) {
				this.write("g_array_set_size(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.writePostfix(obj, "->len + 1)");
			}
			else
				this.#writeListAddInsert(obj, false, "g_array_append_val", args);
			break;
		case FuId.LIST_ADD_RANGE:
			if (obj.type.asClassType().getElementType() instanceof FuNumericType) {
				this.write("g_array_append_vals(");
				obj.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.writePostfix(args[0], "->data, ");
				this.writePostfix(args[0], "->len)");
			}
			else
				this.notSupported(obj, method.name);
			break;
		case FuId.LIST_CLEAR:
		case FuId.STACK_CLEAR:
			this.write("g_array_set_size(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", 0)");
			break;
		case FuId.LIST_CONTAINS:
			this.#startArrayContains(obj);
			this.writePostfix(obj, "->data, ");
			this.writePostfix(obj, "->len, ");
			this.#writeUnstorage(args[0]);
			this.writeChar(41);
			break;
		case FuId.LIST_INSERT:
			this.#writeListAddInsert(obj, true, "g_array_insert_val", args);
			break;
		case FuId.LIST_LAST:
		case FuId.STACK_PEEK:
			this.#startArrayIndexing(obj, obj.type.asClassType().getElementType());
			this.writePostfix(obj, "->len - 1)");
			break;
		case FuId.LIST_REMOVE_AT:
			this.writeCall("g_array_remove_index", obj, args[0]);
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.writeCall("g_array_remove_range", obj, args[0], args[1]);
			break;
		case FuId.LIST_SORT_ALL:
			this.write("g_array_sort(");
			obj.accept(this, FuPriority.ARGUMENT);
			let typeId2 = obj.type.asClassType().getElementType().id;
			this.write(", FuCompare_");
			this.writeNumericType(typeId2);
			this.writeChar(41);
			this.#compares.add(typeId2);
			break;
		case FuId.QUEUE_CLEAR:
			let elementType3 = obj.type.asClassType().getElementType();
			if (GenC.#hasDictionaryDestroy(elementType3)) {
				this.write("g_queue_clear_full(");
				this.#writeUnstorage(obj);
				this.write(", ");
				this.#writeDictionaryDestroy(elementType3);
			}
			else {
				this.write("g_queue_clear(");
				this.#writeUnstorage(obj);
			}
			this.writeChar(41);
			break;
		case FuId.QUEUE_DEQUEUE:
			this.#writeQueueGet("g_queue_pop_head", obj, parent);
			break;
		case FuId.QUEUE_ENQUEUE:
			this.write("g_queue_push_tail(");
			this.#writeUnstorage(obj);
			this.write(", ");
			this.#writeGPointerCast(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.QUEUE_PEEK:
			this.#writeQueueGet("g_queue_peek_head", obj, parent);
			break;
		case FuId.STACK_POP:
			if (parent == FuPriority.STATEMENT)
				this.writePostfix(obj, "->len--");
			else {
				this.#startArrayIndexing(obj, obj.type.asClassType().getElementType());
				this.write("--");
				this.writePostfix(obj, "->len)");
			}
			break;
		case FuId.HASH_SET_ADD:
			this.write("g_hash_table_add(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeGPointerCast(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.HASH_SET_CLEAR:
		case FuId.DICTIONARY_CLEAR:
			this.writeCall("g_hash_table_remove_all", obj);
			break;
		case FuId.HASH_SET_CONTAINS:
		case FuId.DICTIONARY_CONTAINS_KEY:
			this.#startDictionaryLookup("g_hash_table_contains", obj, args[0]);
			this.writeChar(41);
			break;
		case FuId.HASH_SET_REMOVE:
		case FuId.DICTIONARY_REMOVE:
			this.#startDictionaryLookup("g_hash_table_remove", obj, args[0]);
			this.writeChar(41);
			break;
		case FuId.SORTED_SET_ADD:
			this.write("g_tree_insert(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeGPointerCast(obj.type.asClassType().getKeyType(), args[0]);
			this.write(", NULL)");
			break;
		case FuId.DICTIONARY_ADD:
			this.#startDictionaryInsert(obj, args[0]);
			let valueType = obj.type.asClassType().getValueType().asClassType();
			switch (valueType.class.id) {
			case FuId.LIST_CLASS:
			case FuId.STACK_CLASS:
			case FuId.HASH_SET_CLASS:
			case FuId.SORTED_SET_CLASS:
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.STRING_WRITER_CLASS:
				this.writeNewStorage(valueType);
				break;
			default:
				if (valueType.class.isPublic && valueType.class.constructor_ != null && valueType.class.constructor_.visibility == FuVisibility.PUBLIC) {
					this.writeName(valueType.class);
					this.write("_New()");
				}
				else {
					this.write("malloc(sizeof(");
					this.writeType(valueType, false);
					this.write("))");
				}
				break;
			}
			this.writeChar(41);
			break;
		case FuId.SORTED_SET_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
			this.writeCall("g_tree_remove_all", obj);
			break;
		case FuId.SORTED_SET_CONTAINS:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
			this.#startDictionaryLookup("g_tree_lookup_extended", obj, args[0]);
			this.write(", NULL, NULL)");
			break;
		case FuId.SORTED_SET_REMOVE:
		case FuId.SORTED_DICTIONARY_REMOVE:
			this.#startDictionaryLookup("g_tree_remove", obj, args[0]);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_FLUSH:
			this.include("stdio.h");
			this.writeCall("fflush", obj);
			break;
		case FuId.TEXT_WRITER_WRITE:
			this.#writeTextWriterWrite(obj, args, false);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS)
				this.writeCall("g_string_append_c", obj, args[0]);
			else
				this.writeCall("putc", args[0], obj);
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS)
				this.writeCall("g_string_append_unichar", obj, args[0]);
			else {
				this.include("stdio.h");
				this.include("glib.h");
				this.#textWriterWriteCodePoint = true;
				this.writeCall("FuTextWriter_WriteCodePoint", obj, args[0]);
			}
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			this.#writeTextWriterWrite(obj, args, true);
			break;
		case FuId.CONSOLE_READ_LINE:
			this.include("stdio.h");
			this.#consoleReadLine = true;
			this.write("FuConsole_ReadLine()");
			break;
		case FuId.CONSOLE_WRITE:
			this.#writeConsoleWrite(args, false);
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.#writeConsoleWrite(args, true);
			break;
		case FuId.STRING_WRITER_CLEAR:
			this.write("g_string_truncate(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", 0)");
			break;
		case FuId.STRING_WRITER_TO_STRING:
			this.writePostfix(obj, "->str");
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.write("(union { ");
			this.writeType(method.firstParameter().type, false);
			this.write(" from; ");
			this.writeType(type, false);
			this.write(" to; }){ ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(" }.to");
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.#writeGlib("g_base64_encode(");
			this.writeArrayPtrAdd(args[0], args[1]);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.writeStringLength(args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			if (parent == FuPriority.PRIMARY)
				this.writeChar(40);
			this.includeStdInt();
			this.write("(const uint8_t *) ");
			args[0].accept(this, FuPriority.PRIMARY);
			if (parent == FuPriority.PRIMARY)
				this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.include("string.h");
			this.write("memcpy(");
			this.writeArrayPtrAdd(args[1], args[2]);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", strlen(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("))");
			break;
		case FuId.U_T_F8_GET_STRING:
			this.include("string.h");
			this.#stringSubstring = true;
			this.write("FuString_Substring((const char *) ");
			this.writeArrayPtrAdd(args[0], args[1]);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.writeCall("getenv", args[0]);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.includeStdInt();
			this.include("sys/time.h");
			this.#dateTimeOffsetUtcNowToUnixTimeMilliseconds = true;
			this.write("FuDateTimeOffset_UtcNow_ToUnixTimeMilliseconds()");
			break;
		case FuId.REGEX_COMPILE:
			this.#writeGlib("g_regex_new(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeCRegexOptions(args);
			this.write(", 0, NULL)");
			break;
		case FuId.REGEX_ESCAPE:
			this.#writeGlib("g_regex_escape_string(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", -1)");
			break;
		case FuId.REGEX_IS_MATCH_STR:
			this.#writeGlib("g_regex_match_simple(");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeCRegexOptions(args);
			this.write(", 0)");
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			this.write("g_regex_match(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", 0, NULL)");
			break;
		case FuId.MATCH_FIND_STR:
			this.#matchFind = true;
			this.write("FuMatch_Find(&");
			obj.accept(this, FuPriority.PRIMARY);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeCRegexOptions(args);
			this.writeChar(41);
			break;
		case FuId.MATCH_FIND_REGEX:
			this.write("g_regex_match(");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", 0, &");
			obj.accept(this, FuPriority.PRIMARY);
			this.writeChar(41);
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writeCall("g_match_info_fetch", obj, args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
		case FuId.JSON_ELEMENT_IS_OBJECT:
		case FuId.JSON_ELEMENT_IS_ARRAY:
		case FuId.JSON_ELEMENT_IS_STRING:
		case FuId.JSON_ELEMENT_IS_NUMBER:
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
		case FuId.JSON_ELEMENT_IS_NULL:
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			this.hasJsonElement = true;
			this.include("errno.h");
			this.include("limits.h");
			this.includeStdBool();
			this.includeStdDef();
			this.include("string.h");
			this.#stringSubstring = true;
			this.#sharedMake = true;
			this.#sharedAddRef = true;
			this.#intFunctions.add(FuId.INT_TRY_PARSE);
			this.#doubleTryParse = true;
			this.#listFrees.add(FuId.NONE);
			this.writeCCall(obj, method, args);
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_LOG2:
		case FuId.MATH_SQRT:
			this.#writeCMathFloating(method.name, args);
			break;
		case FuId.MATH_ABS:
			switch (args[0].type.id) {
			case FuId.N_INT_TYPE:
				this.writeCall("(ptrdiff_t) llabs", args[0]);
				break;
			case FuId.LONG_TYPE:
				this.writeCall("llabs", args[0]);
				break;
			case FuId.FLOAT_TYPE:
				this.includeMath();
				this.writeCall("fabsf", args[0]);
				break;
			case FuId.DOUBLE_TYPE:
			case FuId.FLOAT_INT_TYPE:
				this.includeMath();
				this.writeCall("fabs", args[0]);
				break;
			default:
				this.writeCall("abs", args[0]);
				break;
			}
			break;
		case FuId.MATH_CEILING:
			this.#writeCMathFloating("ceil", args);
			break;
		case FuId.MATH_CLAMP:
			if (this.#writeMathClampMaxMin(type, method, args)) {
				this.includeMath();
				this.write(type.id == FuId.DOUBLE_TYPE ? "fmin(fmax(" : "fminf(fmaxf(");
				this.writeClampAsMinMax(args);
			}
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.#writeCMathFloating("fma", args);
			break;
		case FuId.MATH_IS_FINITE:
			this.includeMath();
			this.writeCall("isfinite", args[0]);
			break;
		case FuId.MATH_IS_INFINITY:
			this.includeMath();
			this.writeCall("isinf", args[0]);
			break;
		case FuId.MATH_IS_NA_N:
			this.includeMath();
			this.writeCall("isnan", args[0]);
			break;
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			if (this.#writeMathClampMaxMin(type, method, args)) {
				this.writeChar(102);
				this.#writeCMathFloating(method.name, args);
			}
			break;
		case FuId.MATH_ROUND:
			this.#writeCMathFloating("round", args);
			break;
		case FuId.MATH_TRUNCATE:
			this.#writeCMathFloating("trunc", args);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	visitCallExpr(expr, parent)
	{
		if (!this.tryWriteTemporary(expr))
			super.visitCallExpr(expr, parent);
	}

	#writeDictionaryIndexing(function_, expr, parent)
	{
		let valueType = expr.left.type.asClassType().getValueType();
		if (valueType instanceof FuIntegerType && valueType.id != FuId.LONG_TYPE) {
			this.#writeGPointerToInt(valueType);
			this.#startDictionaryLookup(function_, expr.left, expr.right);
			this.write("))");
		}
		else if (valueType instanceof FuFloatingType) {
			this.#writeGPointerToFloating(valueType);
			this.#startDictionaryLookup(function_, expr.left, expr.right);
			this.write(") }.f");
		}
		else {
			if (parent > FuPriority.MUL)
				this.writeChar(40);
			let storage;
			if ((storage = valueType) instanceof FuStorageType && (storage.class.id == FuId.NONE || storage.class.id == FuId.ARRAY_STORAGE_CLASS))
				this.#writeDynamicArrayCast(valueType);
			else {
				this.writeStaticCastType(valueType);
				if (valueType instanceof FuEnum) {
					console.assert(parent <= FuPriority.MUL, "Should close two parens");
					this.write("GPOINTER_TO_INT(");
				}
			}
			this.#startDictionaryLookup(function_, expr.left, expr.right);
			this.writeChar(41);
			if (parent > FuPriority.MUL || valueType instanceof FuEnum)
				this.writeChar(41);
		}
	}

	writeIndexingExpr(expr, parent)
	{
		let klass;
		if ((klass = expr.left.type) instanceof FuClassType) {
			switch (klass.class.id) {
			case FuId.ARRAY_STORAGE_CLASS:
				if (klass.id == FuId.MAIN_ARGS_TYPE) {
					this.writeArgsIndexing(expr.right);
					return;
				}
				break;
			case FuId.LIST_CLASS:
				if (klass.getElementType() instanceof FuArrayStorageType) {
					this.writeChar(40);
					this.#writeDynamicArrayCast(klass.getElementType());
					this.writePostfix(expr.left, "->data)[");
					expr.right.accept(this, FuPriority.ARGUMENT);
					this.writeChar(93);
				}
				else {
					this.#startArrayIndexing(expr.left, klass.getElementType());
					expr.right.accept(this, FuPriority.ARGUMENT);
					this.writeChar(41);
				}
				return;
			case FuId.DICTIONARY_CLASS:
				this.#writeDictionaryIndexing("g_hash_table_lookup", expr, parent);
				return;
			case FuId.SORTED_DICTIONARY_CLASS:
				this.#writeDictionaryIndexing("g_tree_lookup", expr, parent);
				return;
			default:
				break;
			}
		}
		super.writeIndexingExpr(expr, parent);
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.PLUS:
			if (expr.type.id == FuId.STRING_STORAGE_TYPE) {
				if (this.tryWriteTemporary(expr))
					return;
				this.#stringFormat = true;
				this.include("stdarg.h");
				this.include("stdio.h");
				this.write("FuString_Format(\"%s%s\", ");
				expr.left.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				expr.right.accept(this, FuPriority.ARGUMENT);
				this.writeChar(41);
				return;
			}
			break;
		case FuToken.EQUAL:
		case FuToken.NOT_EQUAL:
		case FuToken.GREATER:
			let str = GenC.isStringEmpty(expr);
			if (str != null) {
				this.writePostfix(str, expr.op == FuToken.EQUAL ? "[0] == '\\0'" : "[0] != '\\0'");
				return;
			}
			break;
		case FuToken.ADD_ASSIGN:
			if (expr.left.type.id == FuId.STRING_STORAGE_TYPE) {
				let rightInterpolated;
				if ((rightInterpolated = expr.right) instanceof FuInterpolatedString) {
					this.#stringAssign = true;
					this.write("FuString_Assign(&");
					expr.left.accept(this, FuPriority.PRIMARY);
					this.#stringFormat = true;
					this.include("stdarg.h");
					this.include("stdio.h");
					this.write(", FuString_Format(\"%s");
					this.writePrintfFormat(rightInterpolated);
					this.write("\", ");
					expr.left.accept(this, FuPriority.ARGUMENT);
					this.writeInterpolatedStringArgs(rightInterpolated);
					this.writeChar(41);
				}
				else {
					this.include("string.h");
					this.#stringAppend = true;
					this.write("FuString_Append(&");
					expr.left.accept(this, FuPriority.PRIMARY);
					this.write(", ");
					expr.right.accept(this, FuPriority.ARGUMENT);
				}
				this.writeChar(41);
				return;
			}
			break;
		case FuToken.IS:
			this.notSupported(expr, "'is' operator");
			break;
		default:
			break;
		}
		super.visitBinaryExpr(expr, parent);
	}

	writeResource(name, length)
	{
		this.write("FuResource_");
		this.writeResourceName(name);
	}

	visitLambdaExpr(expr)
	{
		this.notSupported(expr, "Lambda expression");
	}

	#writeDestructLoopOrSwitch(loopOrSwitch)
	{
		for (let i = this.#varsToDestruct.length; --i >= 0;) {
			let def = this.#varsToDestruct[i];
			if (!loopOrSwitch.encloses(def))
				break;
			this.#writeDestruct(def);
		}
	}

	#trimVarsToDestruct(i)
	{
		this.#varsToDestruct.splice(i, this.#varsToDestruct.length - i);
	}

	cleanupBlock(statement)
	{
		let i = this.#varsToDestruct.length;
		for (; i > 0; i--) {
			let def = this.#varsToDestruct[i - 1];
			if (def.parent != statement)
				break;
			if (statement.completesNormally())
				this.#writeDestruct(def);
		}
		this.#trimVarsToDestruct(i);
	}

	visitBlock(statement)
	{
		let wasConditionVarInScope = this.#conditionVarInScope;
		super.visitBlock(statement);
		this.#conditionVarInScope = wasConditionVarInScope;
	}

	visitBreak(statement)
	{
		this.#writeDestructLoopOrSwitch(statement.loopOrSwitch);
		super.visitBreak(statement);
	}

	visitContinue(statement)
	{
		this.#writeDestructLoopOrSwitch(statement.loop);
		super.visitContinue(statement);
	}

	visitExpr(statement)
	{
		let throwingMethod = GenC.#getThrowingMethod(statement);
		if (throwingMethod != null) {
			this.writeTemporaries(statement);
			this.ensureChildBlock();
			statement.accept(this, this.#startForwardThrow(throwingMethod));
			this.#endForwardThrow(throwingMethod);
			this.cleanupTemporaries();
		}
		else if (GenC.#needsOwningTemporary(statement)) {
			let klass = statement.type;
			this.writeTemporaries(statement);
			this.#writeDestructMethodName(klass);
			this.writeChar(40);
			statement.accept(this, FuPriority.ARGUMENT);
			if (klass.class.id == FuId.STRING_WRITER_CLASS)
				this.write(", TRUE");
			this.writeLine(");");
			this.cleanupTemporaries();
		}
		else
			super.visitExpr(statement);
	}

	#startForeachHashTable(statement)
	{
		this.openBlock();
		this.writeLine("GHashTableIter fudictit;");
		this.write("g_hash_table_iter_init(&fudictit, ");
		statement.collection.accept(this, FuPriority.ARGUMENT);
		this.writeLine(");");
	}

	#writeDictIterVar(iter, value)
	{
		this.writeTypeAndName(iter);
		this.write(" = ");
		if (iter.type instanceof FuIntegerType && iter.type.id != FuId.LONG_TYPE) {
			this.#writeGPointerToInt(iter.type);
			this.write(value);
			this.writeChar(41);
		}
		else if (iter.type instanceof FuFloatingType) {
			this.write("*(const ");
			this.write(iter.type.name);
			this.write(" *) &");
			this.write(value);
		}
		else {
			this.writeStaticCastType(iter.type);
			this.write(value);
		}
		this.writeCharLine(59);
	}

	visitForeach(statement)
	{
		let klass;
		if ((klass = statement.collection.type) instanceof FuClassType) {
			let element = statement.getVar().name;
			switch (klass.class.id) {
			case FuId.STRING_CLASS:
				this.write("for (");
				this.writeStringPtrType();
				this.writeCamelCaseNotKeyword(element);
				this.write(" = ");
				statement.collection.accept(this, FuPriority.ARGUMENT);
				this.write("; *");
				this.writeCamelCaseNotKeyword(element);
				this.write(" != '\\0'; ");
				this.writeCamelCaseNotKeyword(element);
				this.write("++)");
				this.writeChild(statement.body);
				break;
			case FuId.ARRAY_STORAGE_CLASS:
				this.write("for (int ");
				this.writeCamelCaseNotKeyword(element);
				if (klass.id == FuId.MAIN_ARGS_TYPE) {
					this.write(" = 1; ");
					this.writeCamelCaseNotKeyword(element);
					this.write(" < argc");
				}
				else {
					this.write(" = 0; ");
					this.writeCamelCaseNotKeyword(element);
					this.write(" < ");
					let array = klass;
					this.visitLiteralLong(BigInt(array.length), FuPriority.REL);
				}
				this.write("; ");
				this.writeCamelCaseNotKeyword(element);
				this.write("++)");
				this.writeChild(statement.body);
				break;
			case FuId.LIST_CLASS:
				this.write("for (");
				let elementType = klass.getElementType();
				this.writeType(elementType, false);
				this.write(" const *");
				this.writeCamelCaseNotKeyword(element);
				this.write(" = (");
				this.writeType(elementType, false);
				this.write(" const *) ");
				this.writePostfix(statement.collection, "->data, ");
				for (; elementType.isArray(); elementType = elementType.asClassType().getElementType())
					this.writeChar(42);
				let elementClass;
				if ((elementClass = elementType) instanceof FuClassType && (elementClass.class.id == FuId.LIST_CLASS || !(elementType instanceof FuStorageType)))
					this.write("* const ");
				this.write("*fuend = ");
				this.writeCamelCaseNotKeyword(element);
				this.write(" + ");
				this.writePostfix(statement.collection, "->len; ");
				this.writeCamelCaseNotKeyword(element);
				this.write(" < fuend; ");
				this.writeCamelCaseNotKeyword(element);
				this.write("++)");
				this.writeChild(statement.body);
				break;
			case FuId.HASH_SET_CLASS:
				this.#startForeachHashTable(statement);
				this.writeLine("gpointer fukey;");
				this.write("while (g_hash_table_iter_next(&fudictit, &fukey, NULL)) ");
				this.openBlock();
				this.#writeDictIterVar(statement.getVar(), "fukey");
				this.flattenBlock(statement.body);
				this.closeBlock();
				this.closeBlock();
				break;
			case FuId.SORTED_SET_CLASS:
				this.write("for (GTreeNode *fusetit = g_tree_node_first(");
				statement.collection.accept(this, FuPriority.ARGUMENT);
				this.write("); fusetit != NULL; fusetit = g_tree_node_next(fusetit)) ");
				this.openBlock();
				this.#writeDictIterVar(statement.getVar(), "g_tree_node_key(fusetit)");
				this.flattenBlock(statement.body);
				this.closeBlock();
				break;
			case FuId.DICTIONARY_CLASS:
				this.#startForeachHashTable(statement);
				this.writeLine("gpointer fukey, fuvalue;");
				this.write("while (g_hash_table_iter_next(&fudictit, &fukey, &fuvalue)) ");
				this.openBlock();
				this.#writeDictIterVar(statement.getVar(), "fukey");
				this.#writeDictIterVar(statement.getValueVar(), "fuvalue");
				this.flattenBlock(statement.body);
				this.closeBlock();
				this.closeBlock();
				break;
			case FuId.SORTED_DICTIONARY_CLASS:
				this.write("for (GTreeNode *fudictit = g_tree_node_first(");
				statement.collection.accept(this, FuPriority.ARGUMENT);
				this.write("); fudictit != NULL; fudictit = g_tree_node_next(fudictit)) ");
				this.openBlock();
				this.#writeDictIterVar(statement.getVar(), "g_tree_node_key(fudictit)");
				this.#writeDictIterVar(statement.getValueVar(), "g_tree_node_value(fudictit)");
				this.flattenBlock(statement.body);
				this.closeBlock();
				break;
			default:
				this.notSupported(statement.collection, klass.class.name);
				break;
			}
		}
		else
			this.notSupported(statement.collection, statement.collection.type.toString());
	}

	startIf(expr)
	{
		if (this.#hasTemporariesToDestruct()) {
			if (!this.#conditionVarInScope) {
				this.#conditionVarInScope = true;
				this.write("bool ");
			}
			this.write("fucondition = ");
			expr.accept(this, FuPriority.ARGUMENT);
			this.writeCharLine(59);
			this.cleanupTemporaries();
			this.write("if (fucondition)");
		}
		else
			super.startIf(expr);
	}

	visitLock(statement)
	{
		this.write("mtx_lock(&");
		statement.lock.accept(this, FuPriority.PRIMARY);
		this.writeLine(");");
		statement.body.acceptStatement(this);
		this.write("mtx_unlock(&");
		statement.lock.accept(this, FuPriority.PRIMARY);
		this.writeLine(");");
	}

	#writeReturnVoidNoException()
	{
		this.writeLine(this.currentMethod.id == FuId.MAIN ? "return 0;" : "return true;");
	}

	visitReturn(statement)
	{
		let symbol;
		let local;
		if (statement.value == null || statement.value instanceof FuLiteral) {
			this.#writeDestructAll();
			if (statement.value == null && this.currentMethod.throws.length > 0)
				this.#writeReturnVoidNoException();
			else
				super.visitReturn(statement);
		}
		else if ((symbol = statement.value) instanceof FuSymbolReference && (local = symbol.symbol) instanceof FuVar) {
			if (this.#varsToDestruct.includes(local)) {
				this.#writeDestructAll(local);
				this.write("return ");
				let resultPtr;
				if ((resultPtr = this.currentMethod.type) instanceof FuClassType && !(resultPtr instanceof FuStorageType))
					this.#writeClassPtr(resultPtr.class, symbol, FuPriority.ARGUMENT);
				else
					symbol.accept(this, FuPriority.ARGUMENT);
				this.writeCharLine(59);
			}
			else {
				this.#writeDestructAll();
				super.visitReturn(statement);
			}
		}
		else {
			this.writeTemporaries(statement.value);
			let throwingMethod = this.currentMethod.type instanceof FuNumericType ? GenC.#getThrowingMethod(statement.value) : null;
			let methodRange;
			let throwingRange;
			if (throwingMethod != null && ((methodRange = this.currentMethod.type) instanceof FuRangeType ? (throwingRange = throwingMethod.type) instanceof FuRangeType && methodRange.min == throwingRange.min : throwingMethod.type instanceof FuFloatingType))
				throwingMethod = null;
			if (throwingMethod == null && this.#varsToDestruct.length == 0 && !this.#hasTemporariesToDestruct()) {
				this.#writeDestructAll();
				super.visitReturn(statement);
			}
			else {
				this.ensureChildBlock();
				this.#startDefinition(this.currentMethod.type, true, true);
				this.write("returnValue = ");
				this.writeCoerced(this.currentMethod.type, statement.value, FuPriority.ARGUMENT);
				this.writeCharLine(59);
				this.cleanupTemporaries();
				this.#writeDestructAll();
				if (throwingMethod != null) {
					this.#startForwardThrow(throwingMethod);
					this.write("returnValue");
					this.#endForwardThrow(throwingMethod);
				}
				this.writeLine("return returnValue;");
			}
		}
	}

	needsSwitchVar(expr)
	{
		let substring;
		if ((substring = expr) instanceof FuCallExpr) {
			let id = substring.method.symbol.id;
			if ((id == FuId.STRING_SUBSTRING && substring.method.left.isLocalReference()) || id == FuId.U_T_F8_GET_STRING)
				return !substring.arguments_.every(arg => arg.isConst(true) || arg.isLocalReference());
		}
		return super.needsSwitchVar(expr);
	}

	writeSwitchCaseBody(statements)
	{
		let konst;
		if (statements[0] instanceof FuVar || ((konst = statements[0]) instanceof FuConst && konst.type instanceof FuArrayStorageType))
			this.writeCharLine(59);
		let varsToDestructCount = this.#varsToDestruct.length;
		this.writeStatements(statements);
		this.#trimVarsToDestruct(varsToDestructCount);
	}

	visitSwitch(statement)
	{
		if (statement.isTypeMatching())
			this.notSupported(statement, "Type-matching 'switch'");
		else
			super.visitSwitch(statement);
	}

	visitThrow(statement)
	{
		this.#writeThrow();
	}

	#tryWriteCallAndReturn(statements, lastCallIndex, returnValue)
	{
		if (this.#varsToDestruct.length > 0)
			return false;
		for (let i = 0; i < lastCallIndex; i++) {
			let def;
			if ((def = statements[i]) instanceof FuVar && GenC.#needToDestruct(def))
				return false;
		}
		let call;
		if (!((call = statements[lastCallIndex]) instanceof FuExpr))
			return false;
		let throwingMethod = GenC.#getThrowingMethod(call);
		if (throwingMethod == null)
			return false;
		this.writeFirstStatements(statements, lastCallIndex);
		this.write("return ");
		if (throwingMethod.type instanceof FuNumericType) {
			let range;
			if ((range = throwingMethod.type) instanceof FuRangeType) {
				call.accept(this, FuPriority.EQUALITY);
				this.write(" != ");
				this.#writeRangeThrowReturnValue(range);
			}
			else {
				this.includeMath();
				this.writeCall("!isnan", call);
			}
		}
		else if (throwingMethod.type.id == FuId.VOID_TYPE)
			call.accept(this, FuPriority.SELECT);
		else {
			call.accept(this, FuPriority.EQUALITY);
			this.write(" != NULL");
		}
		if (returnValue != null) {
			this.write(" ? ");
			returnValue.accept(this, FuPriority.SELECT);
			this.write(" : ");
			this.#writeThrowReturnValue(this.currentMethod, true);
		}
		else if (this.currentMethod.id == FuId.MAIN)
			this.write(" ? 0 : 1");
		this.writeCharLine(59);
		return true;
	}

	writeStatements(statements)
	{
		let i = statements.length - 2;
		let ret;
		if (i >= 0 && (ret = statements[i + 1]) instanceof FuReturn && this.#tryWriteCallAndReturn(statements, i, ret.value))
			return;
		super.writeStatements(statements);
	}

	writeEnum(enu)
	{
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		this.write("typedef enum ");
		this.openBlock();
		enu.acceptValues(this);
		this.writeNewLine();
		this.indent--;
		this.write("} ");
		this.writeName(enu);
		this.writeCharLine(59);
	}

	#writeTypedef(klass)
	{
		if (klass.callType == FuCallType.STATIC || klass.id == FuId.EXCEPTION_CLASS)
			return;
		this.write("typedef struct ");
		this.writeName(klass);
		this.writeChar(32);
		this.writeName(klass);
		this.writeCharLine(59);
	}

	writeTypedefs(program, pub)
	{
		for (let type = program.first; type != null; type = type.next) {
			if (type instanceof FuClass) {
				const klass = type;
				if (klass.isPublic == pub)
					this.#writeTypedef(klass);
			}
			else if (type instanceof FuEnum) {
				const enu = type;
				if ((enu.isPublic || this.writtenTypes.has(enu)) == pub)
					this.writeEnum(enu);
			}
			else
				throw new Error();
		}
	}

	#writeInstanceParameters(method)
	{
		this.writeChar(40);
		if (!method.isMutator())
			this.write("const ");
		this.writeName(method.parent);
		this.write(" *self");
		this.writeRemainingParameters(method, false, false);
	}

	#writeSignature(method)
	{
		let klass = method.parent;
		if (!klass.isPublic || method.visibility != FuVisibility.PUBLIC)
			this.write("static ");
		this.#writeReturnType(method);
		this.writeName(klass);
		this.writeChar(95);
		this.write(method.name);
		if (method.callType != FuCallType.STATIC)
			this.#writeInstanceParameters(method);
		else if (method.parameters.count() == 0)
			this.write("(void)");
		else
			this.writeParameters(method, false);
	}

	#writeVtblFields(klass)
	{
		let baseClass;
		if ((baseClass = klass.parent) instanceof FuClass)
			this.#writeVtblFields(baseClass);
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let method;
			if ((method = symbol) instanceof FuMethod && method.isAbstractOrVirtual()) {
				this.#writeReturnType(method);
				this.write("(*");
				this.writeCamelCase(method.name);
				this.writeChar(41);
				this.#writeInstanceParameters(method);
				this.writeCharLine(59);
			}
		}
	}

	#writeVtblStruct(klass)
	{
		this.write("typedef struct ");
		this.openBlock();
		this.#writeVtblFields(klass);
		this.indent--;
		this.write("} ");
		this.writeName(klass);
		this.writeLine("Vtbl;");
	}

	getConst(array)
	{
		return "const ";
	}

	writeConst(konst)
	{
		let array;
		if ((array = konst.type) instanceof FuArrayStorageType) {
			this.write("static ");
			this.write(this.getConst(array));
			if (array.getElementType() instanceof FuStringType) {
				this.write("char *const ");
				this.writeName(konst);
				this.#endDefinition(konst.type);
			}
			else
				this.writeTypeAndName(konst);
			this.write(" = ");
			konst.value.accept(this, FuPriority.ARGUMENT);
			this.writeCharLine(59);
		}
		else if (konst.visibility == FuVisibility.PUBLIC) {
			this.write("#define ");
			this.writeName(konst);
			this.writeChar(32);
			konst.value.accept(this, FuPriority.PRIMARY);
			this.writeNewLine();
		}
	}

	writeField(field)
	{
		throw new Error();
	}

	static #hasVtblValue(klass)
	{
		if (klass.callType == FuCallType.STATIC || klass.callType == FuCallType.ABSTRACT)
			return false;
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let method;
			if ((method = symbol) instanceof FuMethod) {
				switch (method.callType) {
				case FuCallType.VIRTUAL:
				case FuCallType.OVERRIDE:
				case FuCallType.SEALED:
					return true;
				default:
					break;
				}
			}
		}
		return false;
	}

	needsConstructor(klass)
	{
		if (klass.id == FuId.MATCH_CLASS)
			return false;
		let baseClass;
		return super.needsConstructor(klass) || GenC.#hasVtblValue(klass) || ((baseClass = klass.parent) instanceof FuClass && this.needsConstructor(baseClass));
	}

	#writeXstructorSignature(name, klass)
	{
		this.write("static void ");
		this.writeName(klass);
		this.writeChar(95);
		this.write(name);
		this.writeChar(40);
		this.writeName(klass);
		this.write(" *self)");
	}

	writeSignatures(klass, pub)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let konst;
			let method;
			if ((konst = symbol) instanceof FuConst && (klass.isPublic && konst.visibility == FuVisibility.PUBLIC) == pub) {
				if (pub) {
					this.writeNewLine();
					this.writeDoc(konst.documentation);
				}
				this.writeConst(konst);
			}
			else if ((method = symbol) instanceof FuMethod && method.isLive && (klass.isPublic && method.visibility == FuVisibility.PUBLIC) == pub && method.callType != FuCallType.ABSTRACT && method.id != FuId.MAIN) {
				this.writeNewLine();
				this.writeMethodDoc(method);
				this.#writeSignature(method);
				this.writeCharLine(59);
			}
		}
	}

	writeClassInternal(klass)
	{
		if (klass.id == FuId.EXCEPTION_CLASS)
			return;
		this.currentClass = klass;
		if (klass.callType != FuCallType.STATIC) {
			this.writeNewLine();
			if (klass.addsVirtualMethods())
				this.#writeVtblStruct(klass);
			this.writeDoc(klass.documentation);
			this.write("struct ");
			this.writeName(klass);
			this.writeChar(32);
			this.openBlock();
			if (GenC.#getVtblPtrClass(klass) == klass) {
				this.write("const ");
				this.writeName(klass);
				this.writeLine("Vtbl *vtbl;");
			}
			if (klass.parent instanceof FuClass) {
				this.writeName(klass.parent);
				this.writeLine(" base;");
			}
			for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
				if (symbol instanceof FuField) {
					const field = symbol;
					let enu;
					if (this.inHeaderFile && (enu = field.type) instanceof FuEnum)
						this.writtenTypes.add(enu);
					this.writeDoc(field.documentation);
					this.writeTypeAndName(field);
					this.writeCharLine(59);
				}
				else if (symbol instanceof FuNative) {
					const nat = symbol;
					this.visitNative(nat);
				}
			}
			this.indent--;
			this.writeLine("};");
			if (this.needsConstructor(klass)) {
				this.#writeXstructorSignature("Construct", klass);
				this.writeCharLine(59);
			}
			if (GenC.#needsDestructor(klass)) {
				this.#writeXstructorSignature("Destruct", klass);
				this.writeCharLine(59);
			}
		}
		this.writeSignatures(klass, false);
	}

	#writeVtbl(definingClass, declaringClass)
	{
		let baseClass;
		if ((baseClass = declaringClass.parent) instanceof FuClass)
			this.#writeVtbl(definingClass, baseClass);
		for (let symbol = declaringClass.first; symbol != null; symbol = symbol.next) {
			let declaredMethod;
			if ((declaredMethod = symbol) instanceof FuMethod && declaredMethod.isAbstractOrVirtual()) {
				let definedMethod = definingClass.tryLookup(declaredMethod.name, false);
				if (declaredMethod != definedMethod) {
					this.writeChar(40);
					this.#writeReturnType(declaredMethod);
					this.write("(*)");
					this.#writeInstanceParameters(declaredMethod);
					this.write(") ");
				}
				this.writeName(definedMethod);
				this.writeCharLine(44);
			}
		}
	}

	writeConstructor(klass)
	{
		if (!this.needsConstructor(klass))
			return;
		this.writeNewLine();
		this.#writeXstructorSignature("Construct", klass);
		this.writeNewLine();
		this.openBlock();
		let baseClass;
		if ((baseClass = klass.parent) instanceof FuClass && this.needsConstructor(baseClass)) {
			this.writeName(baseClass);
			this.writeLine("_Construct(&self->base);");
		}
		if (GenC.#hasVtblValue(klass)) {
			let structClass = GenC.#getVtblStructClass(klass);
			this.write("static const ");
			this.writeName(structClass);
			this.write("Vtbl vtbl = ");
			this.openBlock();
			this.#writeVtbl(klass, structClass);
			this.indent--;
			this.writeLine("};");
			let ptrClass = GenC.#getVtblPtrClass(klass);
			this.#writeSelfForField(ptrClass);
			this.write("vtbl = ");
			if (ptrClass != structClass) {
				this.write("(const ");
				this.writeName(ptrClass);
				this.write("Vtbl *) ");
			}
			this.writeLine("&vtbl;");
		}
		this.#conditionVarInScope = false;
		this.writeConstructorBody(klass);
		this.closeBlock();
	}

	#writeDestructFields(symbol)
	{
		if (symbol != null) {
			this.#writeDestructFields(symbol.next);
			let field;
			if ((field = symbol) instanceof FuField)
				this.#writeDestruct(field);
		}
	}

	writeDestructor(klass)
	{
		if (!GenC.#needsDestructor(klass))
			return;
		this.writeNewLine();
		this.#writeXstructorSignature("Destruct", klass);
		this.writeNewLine();
		this.openBlock();
		this.#writeDestructFields(klass.first);
		let baseClass;
		if ((baseClass = klass.parent) instanceof FuClass && GenC.#needsDestructor(baseClass)) {
			this.writeName(baseClass);
			this.writeLine("_Destruct(&self->base);");
		}
		this.closeBlock();
	}

	#writeNewDelete(klass, define)
	{
		if (!klass.isPublic || klass.constructor_ == null || klass.constructor_.visibility != FuVisibility.PUBLIC)
			return;
		this.writeNewLine();
		this.writeName(klass);
		this.write(" *");
		this.writeName(klass);
		this.write("_New(void)");
		if (define) {
			this.writeNewLine();
			this.openBlock();
			this.writeName(klass);
			this.write(" *self = (");
			this.writeName(klass);
			this.write(" *) malloc(sizeof(");
			this.writeName(klass);
			this.writeLine("));");
			if (this.needsConstructor(klass)) {
				this.writeLine("if (self != NULL)");
				this.indent++;
				this.writeName(klass);
				this.writeLine("_Construct(self);");
				this.indent--;
			}
			this.writeLine("return self;");
			this.closeBlock();
			this.writeNewLine();
		}
		else
			this.writeCharLine(59);
		this.write("void ");
		this.writeName(klass);
		this.write("_Delete(");
		this.writeName(klass);
		this.write(" *self)");
		if (define) {
			this.writeNewLine();
			this.openBlock();
			if (GenC.#needsDestructor(klass)) {
				this.writeLine("if (self == NULL)");
				this.indent++;
				this.writeLine("return;");
				this.indent--;
				this.writeName(klass);
				this.writeLine("_Destruct(self);");
			}
			this.writeLine("free(self);");
			this.closeBlock();
		}
		else
			this.writeCharLine(59);
	}

	static #canThrow(type)
	{
		switch (type.id) {
		case FuId.VOID_TYPE:
		case FuId.FLOAT_TYPE:
		case FuId.DOUBLE_TYPE:
			return true;
		default:
			if (type instanceof FuRangeType)
				return true;
			else if (type instanceof FuStorageType)
				return false;
			else if (type instanceof FuClassType)
				return !type.nullable;
			else
				return false;
		}
	}

	writeMethod(method)
	{
		if (!method.isLive || method.callType == FuCallType.ABSTRACT)
			return;
		if (method.throws.length > 0 && !GenC.#canThrow(method.type))
			this.notSupported(method, "Throwing from this method type");
		this.writeNewLine();
		if (method.id == FuId.MAIN) {
			this.write("int main(");
			this.write(method.parameters.count() == 1 ? "int argc, char **argv)" : "void)");
		}
		else {
			this.#writeSignature(method);
			for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
				if (GenC.#needToDestruct(param))
					this.#varsToDestruct.push(param);
			}
		}
		this.writeNewLine();
		this.currentMethod = method;
		this.#conditionVarInScope = false;
		this.openBlock();
		let block;
		if ((block = method.body) instanceof FuBlock) {
			let statements = block.statements;
			if (!block.completesNormally())
				this.writeStatements(statements);
			else if (method.throws.length > 0 && method.type.id == FuId.VOID_TYPE) {
				if (statements.length == 0 || !this.#tryWriteCallAndReturn(statements, statements.length - 1, null)) {
					this.writeStatements(statements);
					this.#writeDestructAll();
					this.#writeReturnVoidNoException();
				}
			}
			else {
				this.writeStatements(statements);
				this.#writeDestructAll();
			}
		}
		else
			method.body.acceptStatement(this);
		this.#varsToDestruct.length = 0;
		this.closeBlock();
		this.currentMethod = null;
	}

	#startLibraryMethod(type, klassName, method, paramType)
	{
		this.writeNewLine();
		this.write("static ");
		this.write(type);
		this.write(" Fu");
		this.write(klassName);
		this.writeChar(95);
		this.write(method);
		this.writeChar(40);
		this.write(paramType);
	}

	#writeIntMaxMin(klassName, method, type, op)
	{
		this.#startLibraryMethod(type, klassName, method, type);
		this.write(" x, ");
		this.write(type);
		this.writeLine(" y)");
		this.openBlock();
		this.write("return x ");
		this.writeChar(op);
		this.writeLine(" y ? x : y;");
		this.closeBlock();
	}

	#startTryParseLibrary(klassName, type, baseParam)
	{
		this.#startLibraryMethod("bool", klassName, "TryParse", type);
		this.write(" *result, const char *str");
		this.write(baseParam);
		this.writeCharLine(41);
		this.openBlock();
		this.writeLine("if (*str == '\\0')");
		this.writeLine("\treturn false;");
		this.writeLine("char *end;");
		this.writeLine("errno = 0;");
	}

	#writeIntLibrary(klassName, type, methods)
	{
		if (methods.has(FuId.MATH_MIN))
			this.#writeIntMaxMin(klassName, "Min", type, 60);
		if (methods.has(FuId.MATH_MAX))
			this.#writeIntMaxMin(klassName, "Max", type, 62);
		if (methods.has(FuId.MATH_CLAMP)) {
			this.#startLibraryMethod(type, klassName, "Clamp", type);
			this.write(" x, ");
			this.write(type);
			this.write(" minValue, ");
			this.write(type);
			this.writeLine(" maxValue)");
			this.openBlock();
			this.writeLine("return x < minValue ? minValue : x > maxValue ? maxValue : x;");
			this.closeBlock();
		}
		if (methods.has(FuId.INT_TRY_PARSE)) {
			this.#startTryParseLibrary(klassName, type, ", int base");
			if (klassName == "Int") {
				this.writeLine("long l = strtol(str, &end, base);");
				this.writeLine("bool ok = l >= INT_MIN && l <= INT_MAX && *end == '\\0' && errno == 0;");
				this.writeLine("*result = ok ? (int) l : 0;");
				this.writeLine("return ok;");
			}
			else if (klassName == "NInt") {
				this.writeLine("*result =");
				this.writeLine("#if PTRDIFF_MAX == LONG_MAX");
				this.writeLine("\tstrtol");
				this.writeLine("#else");
				this.writeLine("\tstrtoll");
				this.writeLine("#endif");
				this.writeLine("\t(str, &end, base);");
				this.writeLine("return *end == '\\0' && errno == 0;");
			}
			else {
				this.writeLine("*result = strtoll(str, &end, base);");
				this.writeLine("return *end == '\\0' && errno == 0;");
			}
			this.closeBlock();
		}
	}

	#writeClassCode(klass)
	{
		this.currentClass = klass;
		this.writeConstructor(klass);
		this.writeDestructor(klass);
		this.#writeNewDelete(klass, true);
		this.writeMethods(klass);
	}

	#writeLibrary(program)
	{
		this.#writeIntLibrary("Int", "int", this.#intFunctions);
		this.#writeIntLibrary("NInt", "ptrdiff_t", this.#nIntFunctions);
		this.#writeIntLibrary("Long", "int64_t", this.#longFunctions);
		if (this.#floatTryParse) {
			this.#startTryParseLibrary("Float", "float", "");
			this.writeLine("*result = strtof(str, &end);");
			this.writeLine("return *end == '\\0' && errno == 0;");
			this.closeBlock();
		}
		if (this.#doubleTryParse) {
			this.#startTryParseLibrary("Double", "double", "");
			this.writeLine("*result = strtod(str, &end);");
			this.writeLine("return *end == '\\0' && errno == 0;");
			this.closeBlock();
		}
		if (this.#stringAssign) {
			this.writeNewLine();
			this.writeLine("static void FuString_Assign(char **str, char *value)");
			this.openBlock();
			this.writeLine("free(*str);");
			this.writeLine("*str = value;");
			this.closeBlock();
		}
		if (this.#stringSubstring) {
			this.writeNewLine();
			this.writeLine("static char *FuString_Substring(const char *str, size_t len)");
			this.openBlock();
			this.writeLine("char *p = (char *) malloc(len + 1);");
			this.writeLine("memcpy(p, str, len);");
			this.writeLine("p[len] = '\\0';");
			this.writeLine("return p;");
			this.closeBlock();
		}
		if (this.#stringAppend) {
			this.writeNewLine();
			this.writeLine("static void FuString_AppendSubstring(char **str, const char *suffix, size_t suffixLen)");
			this.openBlock();
			this.writeLine("if (suffixLen == 0)");
			this.writeLine("\treturn;");
			this.writeLine("size_t prefixLen = *str == NULL ? 0 : strlen(*str);");
			this.writeLine("*str = realloc(*str, prefixLen + suffixLen + 1);");
			this.writeLine("memcpy(*str + prefixLen, suffix, suffixLen);");
			this.writeLine("(*str)[prefixLen + suffixLen] = '\\0';");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("static void FuString_Append(char **str, const char *suffix)");
			this.openBlock();
			this.writeLine("FuString_AppendSubstring(str, suffix, strlen(suffix));");
			this.closeBlock();
		}
		if (this.#stringIndexOf) {
			this.writeNewLine();
			this.writeLine("static ptrdiff_t FuString_IndexOf(const char *str, const char *needle, size_t startIndex)");
			this.openBlock();
			this.writeLine("const char *p = strstr(str + startIndex, needle);");
			this.writeLine("return p == NULL ? -1 : p - str;");
			this.closeBlock();
		}
		if (this.#stringLastIndexOf) {
			this.writeNewLine();
			this.writeLine("static ptrdiff_t FuString_LastIndexOf(const char *str, const char *needle)");
			this.openBlock();
			this.writeLine("if (needle[0] == '\\0')");
			this.writeLine("\treturn (ptrdiff_t) strlen(str);");
			this.writeLine("ptrdiff_t result = -1;");
			this.writeLine("const char *p = strstr(str, needle);");
			this.write("while (p != NULL) ");
			this.openBlock();
			this.writeLine("result = p - str;");
			this.writeLine("p = strstr(p + 1, needle);");
			this.closeBlock();
			this.writeLine("return result;");
			this.closeBlock();
		}
		if (this.#stringEndsWith) {
			this.writeNewLine();
			this.writeLine("static bool FuString_EndsWith(const char *str, const char *suffix)");
			this.openBlock();
			this.writeLine("size_t strLen = strlen(str);");
			this.writeLine("size_t suffixLen = strlen(suffix);");
			this.writeLine("return strLen >= suffixLen && memcmp(str + strLen - suffixLen, suffix, suffixLen) == 0;");
			this.closeBlock();
		}
		if (this.#stringReplace) {
			this.writeNewLine();
			this.writeLine("static char *FuString_Replace(const char *s, const char *oldValue, const char *newValue)");
			this.openBlock();
			this.write("for (char *result = NULL;;) ");
			this.openBlock();
			this.writeLine("const char *p = strstr(s, oldValue);");
			this.writeLine("if (p == NULL) {");
			this.writeLine("\tFuString_Append(&result, s);");
			this.writeLine("\treturn result == NULL ? strdup(\"\") : result;");
			this.writeCharLine(125);
			this.writeLine("FuString_AppendSubstring(&result, s, p - s);");
			this.writeLine("FuString_Append(&result, newValue);");
			this.writeLine("s = p + strlen(oldValue);");
			this.closeBlock();
			this.closeBlock();
		}
		if (this.#stringFormat) {
			this.writeNewLine();
			this.writeLine("static char *FuString_Format(const char *format, ...)");
			this.openBlock();
			this.writeLine("va_list args;");
			this.writeLine("va_start(args, format);");
			this.writeLine("size_t len = vsnprintf(NULL, 0, format, args) + 1;");
			this.writeLine("va_end(args);");
			this.writeLine("va_start(args, format);");
			this.writeLine("char *str = (char *) malloc(len);");
			this.writeLine("vsnprintf(str, len, format, args);");
			this.writeLine("va_end(args);");
			this.writeLine("return str;");
			this.closeBlock();
		}
		if (this.#textWriterWriteCodePoint) {
			this.writeNewLine();
			this.writeLine("static void FuTextWriter_WriteCodePoint(FILE *f, int c)");
			this.openBlock();
			this.writeLine("char buf[6];");
			this.writeLine("int len = g_unichar_to_utf8(c, buf);");
			this.writeLine("fwrite(buf, 1, len, f);");
			this.closeBlock();
		}
		if (this.#consoleReadLine) {
			this.writeNewLine();
			this.writeLine("static char *FuConsole_ReadLine(void)");
			this.openBlock();
			this.writeLine("char *result = NULL;");
			this.writeLine("size_t len = 0;");
			this.write("for (size_t capacity = 0;;) ");
			this.openBlock();
			this.writeLine("int c = getchar();");
			this.writeLine("if (c == EOF)");
			this.writeLine("\tbreak;");
			this.write("if (len + 1 >= capacity) ");
			this.openBlock();
			this.writeLine("capacity = capacity == 0 ? 16 : capacity << 1;");
			this.writeLine("result = realloc(result, capacity);");
			this.writeLine("if (result == NULL)");
			this.writeLine("\tbreak;");
			this.closeBlock();
			this.writeLine("if (c == '\\n')");
			this.writeLine("\tbreak;");
			this.writeLine("result[len++] = (char) c;");
			this.closeBlock();
			this.writeLine("if (result != NULL)");
			this.writeLine("\tresult[len] = '\\0';");
			this.writeLine("return result;");
			this.closeBlock();
		}
		if (this.#matchFind) {
			this.writeNewLine();
			this.writeLine("static bool FuMatch_Find(GMatchInfo **match_info, const char *input, const char *pattern, GRegexCompileFlags options)");
			this.openBlock();
			this.writeLine("GRegex *regex = g_regex_new(pattern, options, 0, NULL);");
			this.writeLine("bool result = g_regex_match(regex, input, 0, match_info);");
			this.writeLine("g_regex_unref(regex);");
			this.writeLine("return result;");
			this.closeBlock();
		}
		if (this.#matchPos) {
			this.writeNewLine();
			this.writeLine("static int FuMatch_GetPos(const GMatchInfo *match_info, int which)");
			this.openBlock();
			this.writeLine("int start;");
			this.writeLine("int end;");
			this.writeLine("g_match_info_fetch_pos(match_info, 0, &start, &end);");
			this.writeLine("switch (which) {");
			this.writeLine("case 0:");
			this.writeLine("\treturn start;");
			this.writeLine("case 1:");
			this.writeLine("\treturn end;");
			this.writeLine("default:");
			this.writeLine("\treturn end - start;");
			this.writeCharLine(125);
			this.closeBlock();
		}
		if (this.#ptrConstruct) {
			this.writeNewLine();
			this.writeLine("static void FuPtr_Construct(void **ptr)");
			this.openBlock();
			this.writeLine("*ptr = NULL;");
			this.closeBlock();
		}
		if (this.#sharedMake || this.#sharedAddRef || this.#sharedRelease) {
			this.writeNewLine();
			this.writeLine("typedef void (*FuMethodPtr)(void *);");
			this.writeLine("typedef struct {");
			this.indent++;
			this.writeLine("size_t count;");
			this.writeLine("size_t unitSize;");
			this.writeLine("size_t refCount;");
			this.writeLine("FuMethodPtr destructor;");
			this.indent--;
			this.writeLine("} FuShared;");
		}
		if (this.#sharedMake) {
			this.writeNewLine();
			this.writeLine("static void *FuShared_Make(size_t count, size_t unitSize, FuMethodPtr constructor, FuMethodPtr destructor)");
			this.openBlock();
			this.writeLine("FuShared *self = (FuShared *) malloc(sizeof(FuShared) + count * unitSize);");
			this.writeLine("self->count = count;");
			this.writeLine("self->unitSize = unitSize;");
			this.writeLine("self->refCount = 1;");
			this.writeLine("self->destructor = destructor;");
			this.write("if (constructor != NULL) ");
			this.openBlock();
			this.writeLine("for (size_t i = 0; i < count; i++)");
			this.writeLine("\tconstructor((char *) (self + 1) + i * unitSize);");
			this.closeBlock();
			this.writeLine("return self + 1;");
			this.closeBlock();
		}
		if (this.#sharedAddRef) {
			this.writeNewLine();
			this.writeLine("static void *FuShared_AddRef(void *ptr)");
			this.openBlock();
			this.writeLine("if (ptr != NULL)");
			this.writeLine("\t((FuShared *) ptr)[-1].refCount++;");
			this.writeLine("return ptr;");
			this.closeBlock();
		}
		if (this.#sharedRelease || this.#sharedAssign) {
			this.writeNewLine();
			this.writeLine("static void FuShared_Release(void *ptr)");
			this.openBlock();
			this.writeLine("if (ptr == NULL)");
			this.writeLine("\treturn;");
			this.writeLine("FuShared *self = (FuShared *) ptr - 1;");
			this.writeLine("if (--self->refCount != 0)");
			this.writeLine("\treturn;");
			this.write("if (self->destructor != NULL) ");
			this.openBlock();
			this.writeLine("for (size_t i = self->count; i > 0;)");
			this.writeLine("\tself->destructor((char *) ptr + --i * self->unitSize);");
			this.closeBlock();
			this.writeLine("free(self);");
			this.closeBlock();
		}
		if (this.#sharedAssign) {
			this.writeNewLine();
			this.writeLine("static void FuShared_Assign(void **ptr, void *value)");
			this.openBlock();
			this.writeLine("FuShared_Release(*ptr);");
			this.writeLine("*ptr = value;");
			this.closeBlock();
		}
		for (const id of new Int32Array(this.#listFrees).sort()) {
			this.writeNewLine();
			this.write("static void ");
			this.#writeListFreeName(id);
			this.writeLine("(void *ptr)");
			this.openBlock();
			switch (id) {
			case FuId.NONE:
				this.write("FuShared_Release(*(void **)");
				break;
			case FuId.STRING_CLASS:
				this.write("free(*(char **)");
				break;
			case FuId.LIST_CLASS:
				this.write("g_array_unref(*(GArray **)");
				break;
			case FuId.QUEUE_CLASS:
				this.write("g_queue_clear((GQueue *)");
				break;
			case FuId.DICTIONARY_CLASS:
				this.write("g_hash_table_unref(*(GHashTable **)");
				break;
			case FuId.SORTED_DICTIONARY_CLASS:
				this.write("g_tree_unref(*(GTree **)");
				break;
			case FuId.REGEX_CLASS:
				this.write("g_regex_unref(*(GRegex **)");
				break;
			case FuId.MATCH_CLASS:
				this.write("g_match_info_unref(*(GMatchInfo **)");
				break;
			default:
				throw new Error();
			}
			this.writeLine(" ptr);");
			this.closeBlock();
		}
		if (this.#treeCompareInteger) {
			this.writeNewLine();
			this.write("static int FuTree_CompareInteger(gconstpointer pa, gconstpointer pb, gpointer user_data)");
			this.openBlock();
			this.writeLine("gintptr a = (gintptr) pa;");
			this.writeLine("gintptr b = (gintptr) pb;");
			this.writeLine("return (a > b) - (a < b);");
			this.closeBlock();
		}
		if (this.#treeCompareString) {
			this.writeNewLine();
			this.write("static int FuTree_CompareString(gconstpointer a, gconstpointer b, gpointer user_data)");
			this.openBlock();
			this.writeLine("return strcmp((const char *) a, (const char *) b);");
			this.closeBlock();
		}
		for (const typeId of new Int32Array(this.#compares).sort()) {
			this.writeNewLine();
			this.write("static int FuCompare_");
			this.writeNumericType(typeId);
			this.writeLine("(const void *pa, const void *pb)");
			this.openBlock();
			this.writeNumericType(typeId);
			this.write(" a = *(const ");
			this.writeNumericType(typeId);
			this.writeLine(" *) pa;");
			this.writeNumericType(typeId);
			this.write(" b = *(const ");
			this.writeNumericType(typeId);
			this.writeLine(" *) pb;");
			switch (typeId) {
			case FuId.S_BYTE_RANGE:
			case FuId.BYTE_RANGE:
			case FuId.SHORT_RANGE:
			case FuId.U_SHORT_RANGE:
				this.writeLine("return a - b;");
				break;
			default:
				this.writeLine("return (a > b) - (a < b);");
				break;
			}
			this.closeBlock();
		}
		for (const typeId of new Int32Array(this.#contains).sort()) {
			this.writeNewLine();
			this.write("static bool FuArray_Contains_");
			if (typeId == FuId.NONE)
				this.write("object(const void * const *a, size_t len, const void *");
			else if (typeId == FuId.STRING_PTR_TYPE)
				this.write("string(const char * const *a, size_t len, const char *");
			else {
				this.writeNumericType(typeId);
				this.write("(const ");
				this.writeNumericType(typeId);
				this.write(" *a, size_t len, ");
				this.writeNumericType(typeId);
			}
			this.writeLine(" value)");
			this.openBlock();
			this.writeLine("for (size_t i = 0; i < len; i++)");
			if (typeId == FuId.STRING_PTR_TYPE)
				this.writeLine("\tif (strcmp(a[i], value) == 0)");
			else
				this.writeLine("\tif (a[i] == value)");
			this.writeLine("\t\treturn true;");
			this.writeLine("return false;");
			this.closeBlock();
		}
		if (this.#dateTimeOffsetUtcNowToUnixTimeMilliseconds) {
			this.writeNewLine();
			this.writeLine("static int64_t FuDateTimeOffset_UtcNow_ToUnixTimeMilliseconds()");
			this.openBlock();
			this.writeLine("struct timeval tv;");
			this.writeLine("gettimeofday(&tv, NULL);");
			this.writeLine("return (int64_t) tv.tv_sec * 1000 + tv.tv_usec / 1000;");
			this.closeBlock();
		}
		if (this.hasJsonElement) {
			for (const klass of program.system.jsonClasses)
				this.#writeTypedef(klass);
			for (const klass of program.system.jsonClasses)
				this.writeClassInternal(klass);
			for (const klass of program.system.jsonClasses)
				this.#writeClassCode(klass);
		}
	}

	writeResources(resources)
	{
		if (Object.keys(resources).length == 0)
			return;
		this.writeNewLine();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			this.write("static const ");
			this.writeNumericType(FuId.BYTE_RANGE);
			this.writeChar(32);
			this.writeResource(name, -1);
			this.writeChar(91);
			this.visitLiteralLong(BigInt(content.length), FuPriority.ARGUMENT);
			this.writeLine("] = {");
			this.writeChar(9);
			this.writeBytes(content);
			this.writeLine(" };");
		}
	}

	writeProgram(program, outputFile, namespace)
	{
		this.namespace = namespace;
		this.writtenTypes.clear();
		this.inHeaderFile = true;
		this.openStringWriter();
		for (const klass of program.classes) {
			if (!klass.isPublic)
				continue;
			for (let member = klass.first; member != null; member = member.next) {
				let field;
				if ((field = member) instanceof FuField && field.visibility == FuVisibility.PUBLIC) {
					this.writeClass(klass, program);
					break;
				}
			}
		}
		for (const klass of program.classes) {
			this.#writeNewDelete(klass, false);
			this.writeSignatures(klass, true);
		}
		this.createHeaderFile(outputFile, ".h");
		this.writeLine("#ifdef __cplusplus");
		this.writeLine("extern \"C\" {");
		this.writeLine("#endif");
		this.writeTypedefs(program, true);
		this.closeStringWriter();
		this.writeNewLine();
		this.writeLine("#ifdef __cplusplus");
		this.writeCharLine(125);
		this.writeLine("#endif");
		this.closeFile();
		this.inHeaderFile = false;
		this.#intFunctions.clear();
		this.#nIntFunctions.clear();
		this.#longFunctions.clear();
		this.#floatTryParse = false;
		this.#doubleTryParse = false;
		this.#stringAssign = false;
		this.#stringSubstring = false;
		this.#stringAppend = false;
		this.#stringIndexOf = false;
		this.#stringLastIndexOf = false;
		this.#stringEndsWith = false;
		this.#stringReplace = false;
		this.#stringFormat = false;
		this.#textWriterWriteCodePoint = false;
		this.#consoleReadLine = false;
		this.#matchFind = false;
		this.#matchPos = false;
		this.#ptrConstruct = false;
		this.#sharedMake = false;
		this.#sharedAddRef = false;
		this.#sharedRelease = false;
		this.#sharedAssign = false;
		this.#listFrees.clear();
		this.#treeCompareInteger = false;
		this.#treeCompareString = false;
		this.#dateTimeOffsetUtcNowToUnixTimeMilliseconds = false;
		this.hasJsonElement = false;
		this.#compares.clear();
		this.#contains.clear();
		this.openStringWriter();
		for (const klass of program.classes)
			this.writeClass(klass, program);
		this.writeResources(program.resources);
		for (const klass of program.classes)
			this.#writeClassCode(klass);
		this.include("stdlib.h");
		this.createImplementationFile(program, outputFile, ".h");
		this.#writeLibrary(program);
		this.writeRegexOptionsEnum(program);
		this.writeTypedefs(program, false);
		this.closeStringWriter();
		this.closeFile();
	}
}

export class GenCl extends GenC
{
	#stringLength;
	#stringEquals;
	#stringStartsWith;
	#bytesEqualsString;

	getTargetName()
	{
		return "OpenCL C";
	}

	includeStdBool()
	{
	}

	includeMath()
	{
	}

	writeNumericType(id)
	{
		switch (id) {
		case FuId.S_BYTE_RANGE:
			this.write("char");
			break;
		case FuId.BYTE_RANGE:
			this.write("uchar");
			break;
		case FuId.SHORT_RANGE:
			this.write("short");
			break;
		case FuId.U_SHORT_RANGE:
			this.write("ushort");
			break;
		case FuId.INT_TYPE:
			this.write("int");
			break;
		case FuId.N_INT_TYPE:
			this.write("ptrdiff_t");
			break;
		case FuId.LONG_TYPE:
			this.write("long");
			break;
		default:
			throw new Error();
		}
	}

	writeStringPtrType()
	{
		this.write("constant char *");
	}

	writeClassType(klass, space)
	{
		switch (klass.class.id) {
		case FuId.NONE:
			if (klass instanceof FuDynamicPtrType)
				this.notSupported(klass, "Dynamic reference");
			else
				super.writeClassType(klass, space);
			break;
		case FuId.STRING_CLASS:
			if (klass.id == FuId.STRING_STORAGE_TYPE)
				this.notSupported(klass, "string()");
			else
				this.writeStringPtrType();
			break;
		default:
			this.notSupported(klass, klass.class.name);
			break;
		}
	}

	writePrintfLongPrefix()
	{
		this.writeChar(108);
	}

	writeInterpolatedStringArgBase(expr)
	{
		expr.accept(this, FuPriority.ARGUMENT);
	}

	visitInterpolatedString(expr, parent)
	{
		this.notSupported(expr, "Interpolated strings");
	}

	writeCamelCaseNotKeyword(name)
	{
		switch (name) {
		case "Constant":
		case "Global":
		case "Kernel":
		case "Local":
		case "Private":
		case "constant":
		case "global":
		case "kernel":
		case "local":
		case "private":
			this.writeCamelCase(name);
			this.writeChar(95);
			break;
		default:
			super.writeCamelCaseNotKeyword(name);
			break;
		}
	}

	getConst(array)
	{
		return array.ptrTaken ? "const " : "constant ";
	}

	writeSubstringEqual(call, literal, parent, not)
	{
		if (not)
			this.writeChar(33);
		if (GenCl.isUTF8GetString(call)) {
			this.#bytesEqualsString = true;
			this.write("FuBytes_Equals(");
			this.writeArrayPtrAdd(call.arguments_[0], call.arguments_[1]);
		}
		else {
			this.#stringStartsWith = true;
			this.write("FuString_StartsWith(");
			this.writeArrayPtrAdd(call.method.left, call.arguments_[0]);
		}
		this.write(", ");
		this.visitLiteralString(literal);
		this.writeChar(41);
	}

	writeEqualStringInternal(left, right, parent, not)
	{
		this.#stringEquals = true;
		if (not)
			this.writeChar(33);
		this.write("FuString_Equals");
		this.writeStrCmpArguments(left, right);
	}

	writeStringLength(expr)
	{
		this.#stringLength = true;
		this.writeCall("strlen", expr);
	}

	#writeConsoleWrite(args, newLine)
	{
		this.write("printf(");
		if (args.length == 0)
			this.write("\"\\n\")");
		else {
			let interpolated;
			if ((interpolated = args[0]) instanceof FuInterpolatedString)
				this.writePrintf(interpolated, newLine);
			else
				this.writePrintfNotInterpolated(args, newLine);
		}
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
			this.writeCCall(obj, method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeStaticCast(type, args[0]);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			obj.accept(this, parent);
			break;
		case FuId.STRING_STARTS_WITH:
			let c = this.getOneAscii(args[0]);
			if (c >= 0) {
				if (parent > FuPriority.EQUALITY)
					this.writeChar(40);
				this.writePostfix(obj, "[0] == ");
				this.visitLiteralChar(c);
				if (parent > FuPriority.EQUALITY)
					this.writeChar(41);
			}
			else {
				this.#stringStartsWith = true;
				this.writeCall("FuString_StartsWith", obj, args[0]);
			}
			break;
		case FuId.STRING_SUBSTRING:
			if (args.length == 1)
				this.writeStringSubstringStart(obj, args, parent);
			else
				this.notSupported(obj, "Substring");
			break;
		case FuId.ARRAY_COPY_TO:
			this.write("for (size_t _i = 0; _i < ");
			args[3].accept(this, FuPriority.REL);
			this.writeLine("; _i++)");
			this.writeChar(9);
			args[1].accept(this, FuPriority.PRIMARY);
			this.writeChar(91);
			this.startAdd(args[2]);
			this.write("_i] = ");
			obj.accept(this, FuPriority.PRIMARY);
			this.writeChar(91);
			this.startAdd(args[0]);
			this.write("_i]");
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			this.writeArrayFill(obj, args);
			break;
		case FuId.CONSOLE_WRITE:
			this.#writeConsoleWrite(args, false);
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.#writeConsoleWrite(args, true);
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
			this.writeCall("as_float", args[0]);
			break;
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
			this.writeCall("as_double", args[0]);
			break;
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
			this.writeCall("as_int", args[0]);
			break;
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.writeCall("as_long", args[0]);
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.writeStringLength(args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.write("for (size_t _i = 0; ");
			args[0].accept(this, FuPriority.PRIMARY);
			this.writeLine("[_i] != '\\0'; _i++)");
			this.writeChar(9);
			args[1].accept(this, FuPriority.PRIMARY);
			this.writeChar(91);
			this.startAdd(args[2]);
			this.write("_i] = ");
			this.writePostfix(args[0], "[_i]");
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_CLAMP:
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_NA_N:
		case FuId.MATH_LOG2:
		case FuId.MATH_ROUND:
		case FuId.MATH_SQRT:
			this.writeMathFloating(type, method, args);
			break;
		case FuId.MATH_ABS:
			if (args[0].type instanceof FuFloatingType)
				this.writeChar(102);
			this.writeCall("abs", args[0]);
			break;
		case FuId.MATH_CEILING:
			this.writeCall("ceil", args[0]);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.writeCall("fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_IS_INFINITY:
			this.writeCall("isinf", args[0]);
			break;
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			if (args[0].type instanceof FuFloatingType || args[1].type instanceof FuFloatingType)
				this.writeChar(102);
			this.writeCall(method.id == FuId.MATH_MAX ? "max" : "min", args[0], args[1]);
			break;
		case FuId.MATH_TRUNCATE:
			this.writeCall("trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeAssert(statement)
	{
	}

	writeSwitchCaseBody(statements)
	{
		if (statements.every(statement => statement instanceof FuAssert))
			this.writeCharLine(59);
		else
			super.writeSwitchCaseBody(statements);
	}

	#writeLibrary()
	{
		if (this.#stringLength) {
			this.writeNewLine();
			this.writeLine("static ptrdiff_t strlen(constant char *str)");
			this.openBlock();
			this.writeLine("ptrdiff_t len = 0;");
			this.writeLine("while (str[len] != '\\0')");
			this.writeLine("\tlen++;");
			this.writeLine("return len;");
			this.closeBlock();
		}
		if (this.#stringEquals) {
			this.writeNewLine();
			this.writeLine("static bool FuString_Equals(constant char *str1, constant char *str2)");
			this.openBlock();
			this.writeLine("for (size_t i = 0; str1[i] == str2[i]; i++) {");
			this.writeLine("\tif (str1[i] == '\\0')");
			this.writeLine("\t\treturn true;");
			this.writeCharLine(125);
			this.writeLine("return false;");
			this.closeBlock();
		}
		if (this.#stringStartsWith) {
			this.writeNewLine();
			this.writeLine("static bool FuString_StartsWith(constant char *str1, constant char *str2)");
			this.openBlock();
			this.writeLine("for (int i = 0; str2[i] != '\\0'; i++) {");
			this.writeLine("\tif (str1[i] != str2[i])");
			this.writeLine("\t\treturn false;");
			this.writeCharLine(125);
			this.writeLine("return true;");
			this.closeBlock();
		}
		if (this.#bytesEqualsString) {
			this.writeNewLine();
			this.writeLine("static bool FuBytes_Equals(const uchar *mem, constant char *str)");
			this.openBlock();
			this.writeLine("for (size_t i = 0; str[i] != '\\0'; i++) {");
			this.writeLine("\tif (mem[i] != str[i])");
			this.writeLine("\t\treturn false;");
			this.writeCharLine(125);
			this.writeLine("return true;");
			this.closeBlock();
		}
	}

	writeProgram(program, outputFile, namespace)
	{
		this.namespace = namespace;
		this.writtenTypes.clear();
		this.#stringLength = false;
		this.#stringEquals = false;
		this.#stringStartsWith = false;
		this.#bytesEqualsString = false;
		this.openStringWriter();
		for (const klass of program.classes) {
			this.currentClass = klass;
			this.writeConstructor(klass);
			this.writeDestructor(klass);
			this.writeMethods(klass);
		}
		this.createFile(null, outputFile);
		this.writeTopLevelNatives(program);
		this.writeRegexOptionsEnum(program);
		this.writeTypedefs(program, true);
		for (const klass of program.classes)
			this.writeSignatures(klass, true);
		this.writeTypedefs(program, false);
		for (const klass of program.classes)
			this.writeClass(klass, program);
		this.writeResources(program.resources);
		this.#writeLibrary();
		this.closeStringWriter();
		this.closeFile();
	}
}

export class GenCpp extends GenCCpp
{
	#hasPriorityQueue;
	#usingStringViewLiterals;
	#hasEnumFlags;
	#numberTryParse;
	#stringReplace;
	#stringToLower;
	#stringToUpper;

	getTargetName()
	{
		return "C++";
	}

	includeStdInt()
	{
		this.include("cstdint");
	}

	includeStdDef()
	{
		this.include("cstddef");
	}

	includeAssert()
	{
		this.include("cassert");
	}

	includeMath()
	{
		this.include("cmath");
	}

	visitLiteralNull()
	{
		this.write("nullptr");
	}

	#startMethodCall(obj)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeMemberOp(obj, null);
	}

	#writeToString(expr, parent)
	{
		let klass;
		if ((klass = expr.type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS) {
			this.#startMethodCall(expr);
			this.write("toString()");
		}
		else
			expr.accept(this, parent);
	}

	writeInterpolatedStringArg(part)
	{
		this.#writeToString(part.argument, FuPriority.ARGUMENT);
	}

	visitInterpolatedString(expr, parent)
	{
		this.include("format");
		this.write("std::format(\"");
		for (const part of expr.parts) {
			this.writeDoublingBraces(part.prefix);
			this.writeChar(123);
			this.writePyFormat(part);
		}
		this.writeDoublingBraces(expr.suffix);
		this.writeChar(34);
		this.writeInterpolatedStringArgs(expr);
		this.writeChar(41);
	}

	#writeCamelCaseNotKeyword(name)
	{
		this.writeCamelCase(name);
		switch (name) {
		case "And":
		case "Asm":
		case "Auto":
		case "Bool":
		case "Break":
		case "Byte":
		case "Case":
		case "Catch":
		case "Char":
		case "Class":
		case "Const":
		case "Continue":
		case "Default":
		case "Delete":
		case "Do":
		case "Double":
		case "Else":
		case "Enum":
		case "Explicit":
		case "Export":
		case "Extern":
		case "False":
		case "Float":
		case "For":
		case "Friend":
		case "Goto":
		case "If":
		case "Inline":
		case "Int":
		case "Long":
		case "Namespace":
		case "New":
		case "Not":
		case "Nullptr":
		case "Operator":
		case "Or":
		case "Override":
		case "Private":
		case "Protected":
		case "Public":
		case "Register":
		case "Return":
		case "Short":
		case "Signed":
		case "Sizeof":
		case "Static":
		case "Struct":
		case "Switch":
		case "Throw":
		case "True":
		case "Try":
		case "Typedef":
		case "Union":
		case "Unsigned":
		case "Using":
		case "Virtual":
		case "Void":
		case "Volatile":
		case "While":
		case "Xor":
		case "and":
		case "asm":
		case "auto":
		case "catch":
		case "char":
		case "delete":
		case "explicit":
		case "export":
		case "extern":
		case "friend":
		case "goto":
		case "inline":
		case "namespace":
		case "not":
		case "nullptr":
		case "operator":
		case "or":
		case "private":
		case "register":
		case "signed":
		case "sizeof":
		case "struct":
		case "try":
		case "typedef":
		case "union":
		case "unsigned":
		case "using":
		case "volatile":
		case "xor":
			this.writeChar(95);
			break;
		default:
			break;
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType)
			this.write(symbol.name);
		else if (symbol instanceof FuVar || symbol instanceof FuMember)
			this.#writeCamelCaseNotKeyword(symbol.name);
		else
			throw new Error();
	}

	writeLocalName(symbol, parent)
	{
		if (symbol instanceof FuField)
			this.write("this->");
		this.writeName(symbol);
	}

	#writeSharedUnique(prefix, unique, suffix)
	{
		this.include("memory");
		this.write(prefix);
		this.write(unique ? "unique" : "shared");
		this.write(suffix);
	}

	#writeCollectionType(klass)
	{
		let elementType = klass.typeArg0;
		let cppType;
		switch (klass.class.id) {
		case FuId.ARRAY_STORAGE_CLASS:
			cppType = "array";
			break;
		case FuId.LIST_CLASS:
			cppType = "vector";
			break;
		case FuId.QUEUE_CLASS:
			cppType = "queue";
			break;
		case FuId.STACK_CLASS:
			cppType = "stack";
			break;
		case FuId.PRIORITY_QUEUE_CLASS:
			this.#hasPriorityQueue = true;
			this.include("queue");
			this.write("std::priority_queue<FuPriorityQueueEntry<");
			this.writeType(elementType, false);
			this.write(", ");
			this.writeType(klass.typeArg1, false);
			this.write(">>");
			return;
		case FuId.HASH_SET_CLASS:
			cppType = "unordered_set";
			break;
		case FuId.SORTED_SET_CLASS:
			cppType = "set";
			break;
		case FuId.DICTIONARY_CLASS:
			cppType = "unordered_map";
			break;
		case FuId.SORTED_DICTIONARY_CLASS:
			cppType = "map";
			break;
		default:
			this.notSupported(klass, klass.class.name);
			return;
		}
		this.include(cppType);
		this.write("std::");
		this.write(cppType);
		this.writeChar(60);
		this.writeType(elementType, false);
		let arrayStorage;
		if ((arrayStorage = klass) instanceof FuArrayStorageType) {
			this.write(", ");
			this.visitLiteralLong(BigInt(arrayStorage.length), FuPriority.ARGUMENT);
		}
		else if (klass.class.typeParameterCount == 2) {
			this.write(", ");
			this.writeType(klass.getValueType(), false);
		}
		this.writeChar(62);
	}

	#writeClassType(klass)
	{
		if (!(klass instanceof FuReadWriteClassType))
			this.write("const ");
		if (klass.class.typeParameterCount == 0) {
			switch (klass.class.id) {
			case FuId.EXCEPTION_CLASS:
				this.writeExceptionClass(klass.class);
				break;
			case FuId.TEXT_WRITER_CLASS:
				this.include("iostream");
				this.write("std::ostream");
				break;
			case FuId.STRING_WRITER_CLASS:
				this.include("sstream");
				this.write("std::ostringstream");
				break;
			case FuId.REGEX_CLASS:
				this.include("regex");
				this.write("std::regex");
				break;
			case FuId.MATCH_CLASS:
				this.include("regex");
				this.write("std::cmatch");
				break;
			case FuId.JSON_ELEMENT_CLASS:
				this.hasJsonElement = true;
				this.write("JsonElement");
				break;
			case FuId.LOCK_CLASS:
				this.include("mutex");
				this.write("std::recursive_mutex");
				break;
			default:
				this.write(klass.class.name);
				break;
			}
		}
		else
			this.#writeCollectionType(klass);
	}

	writeType(type, promote)
	{
		if (type instanceof FuIntegerType)
			this.writeNumericType(this.getTypeId(type, promote));
		else if (type instanceof FuStringStorageType) {
			this.include("string");
			this.write("std::string");
		}
		else if (type instanceof FuStringType) {
			this.include("string_view");
			this.write("std::string_view");
		}
		else if (type instanceof FuDynamicPtrType) {
			const dynamic = type;
			switch (dynamic.class.id) {
			case FuId.REGEX_CLASS:
				this.include("regex");
				this.write("std::regex");
				break;
			case FuId.ARRAY_PTR_CLASS:
				this.#writeSharedUnique("std::", dynamic.unique, "_ptr<");
				this.writeType(dynamic.getElementType(), false);
				this.write("[]>");
				break;
			default:
				this.#writeSharedUnique("std::", dynamic.unique, "_ptr<");
				this.#writeClassType(dynamic);
				this.writeChar(62);
				break;
			}
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			if (klass.class.id == FuId.ARRAY_PTR_CLASS) {
				this.writeType(klass.getElementType(), false);
				if (!(klass instanceof FuReadWriteClassType))
					this.write(" const");
			}
			else
				this.#writeClassType(klass);
			if (!(klass instanceof FuStorageType))
				this.write(" *");
		}
		else
			this.write(type.name);
	}

	#writeNewUniqueArray(unique, elementType, lengthExpr)
	{
		this.#writeSharedUnique("std::make_", unique, "<");
		this.writeType(elementType, false);
		this.writeCall("[]>", lengthExpr);
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.#writeNewUniqueArray(false, elementType, lengthExpr);
	}

	#writeNewUnique(unique, klass)
	{
		this.#writeSharedUnique("std::make_", unique, "<");
		this.#writeClassType(klass);
		this.write(">()");
	}

	writeNew(klass, parent)
	{
		this.#writeNewUnique(false, klass);
	}

	writeStorageInit(def)
	{
	}

	writeVarInit(def)
	{
		if (def.value != null && def.type.id == FuId.STRING_STORAGE_TYPE) {
			this.writeChar(123);
			def.value.accept(this, FuPriority.ARGUMENT);
			this.writeChar(125);
		}
		else if (def.type instanceof FuArrayStorageType) {
			let literal;
			if (def.value == null) {
			}
			else if ((literal = def.value) instanceof FuLiteral && literal.isDefaultValue())
				this.write(" {}");
			else
				throw new Error();
		}
		else
			super.writeVarInit(def);
	}

	static #isSharedPtr(expr)
	{
		if (expr.type instanceof FuDynamicPtrType)
			return true;
		let symbol;
		let loop;
		return (symbol = expr) instanceof FuSymbolReference && (loop = symbol.symbol.parent) instanceof FuForeach && loop.collection.type.asClassType().getElementType() instanceof FuDynamicPtrType;
	}

	writeStaticCast(type, expr)
	{
		let dynamic;
		if ((dynamic = type) instanceof FuDynamicPtrType) {
			this.write("std::static_pointer_cast<");
			this.write(dynamic.class.name);
		}
		else {
			this.write("static_cast<");
			this.writeType(type, false);
		}
		this.write(">(");
		if (expr.type instanceof FuStorageType) {
			this.writeChar(38);
			expr.accept(this, FuPriority.PRIMARY);
		}
		else if (!(type instanceof FuDynamicPtrType) && GenCpp.#isSharedPtr(expr))
			this.writePostfix(expr, ".get()");
		else
			this.getStaticCastInner(type, expr).accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	static #needStringPtrData(expr)
	{
		let call;
		if ((call = expr) instanceof FuCallExpr && call.method.symbol.id == FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE)
			return false;
		return expr.type.id == FuId.STRING_PTR_TYPE;
	}

	writeEqual(left, right, parent, not)
	{
		if (left != null && GenCpp.#needStringPtrData(left) && right.type.id == FuId.NULL_TYPE) {
			this.writePostfix(left, ".data()");
			this.write(GenCpp.getEqOp(not));
			this.write("nullptr");
		}
		else if (left != null && left.type.id == FuId.NULL_TYPE && GenCpp.#needStringPtrData(right)) {
			this.write("nullptr");
			this.write(GenCpp.getEqOp(not));
			this.writePostfix(right, ".data()");
		}
		else
			super.writeEqual(left, right, parent, not);
	}

	static #isClassPtr(type)
	{
		let ptr;
		return (ptr = type) instanceof FuClassType && !(type instanceof FuStorageType) && ptr.class.id != FuId.STRING_CLASS && ptr.class.id != FuId.ARRAY_PTR_CLASS;
	}

	static #isCppPtr(expr)
	{
		if (GenCpp.#isClassPtr(expr.type)) {
			let symbol;
			let loop;
			if ((symbol = expr) instanceof FuSymbolReference && (loop = symbol.symbol.parent) instanceof FuForeach && (symbol.symbol == loop.getVar() ? loop.collection.type.asClassType().typeArg0 : loop.collection.type.asClassType().typeArg1) instanceof FuStorageType)
				return false;
			return true;
		}
		return false;
	}

	writeIndexingExpr(expr, parent)
	{
		let klass = expr.left.type;
		if (parent != FuPriority.ASSIGN) {
			switch (klass.class.id) {
			case FuId.ARRAY_STORAGE_CLASS:
				if (klass.id == FuId.MAIN_ARGS_TYPE) {
					this.include("string_view");
					this.write("std::string_view(");
					this.writeArgsIndexing(expr.right);
					this.writeChar(41);
					return;
				}
				break;
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.#startMethodCall(expr.left);
				this.write("find(");
				this.writeStronglyCoerced(klass.getKeyType(), expr.right);
				this.write(")->second");
				return;
			default:
				break;
			}
		}
		if (GenCpp.#isCppPtr(expr.left)) {
			this.write("(*");
			expr.left.accept(this, FuPriority.PRIMARY);
			this.writeChar(41);
		}
		else
			expr.left.accept(this, FuPriority.PRIMARY);
		this.writeChar(91);
		switch (klass.class.id) {
		case FuId.ARRAY_PTR_CLASS:
		case FuId.ARRAY_STORAGE_CLASS:
		case FuId.LIST_CLASS:
			expr.right.accept(this, FuPriority.ARGUMENT);
			break;
		default:
			this.writeStronglyCoerced(klass.getKeyType(), expr.right);
			break;
		}
		this.writeChar(93);
	}

	writeMemberOp(left, symbol)
	{
		if (symbol != null && symbol.symbol instanceof FuConst)
			this.write("::");
		else if (GenCpp.#isCppPtr(left))
			this.write("->");
		else
			this.writeChar(46);
	}

	writeEnumAsInt(expr, parent)
	{
		this.writeCall("static_cast<int>", expr);
	}

	#writeCollectionObject(obj, priority)
	{
		if (GenCpp.#isCppPtr(obj)) {
			this.writeChar(42);
			obj.accept(this, FuPriority.PRIMARY);
		}
		else
			obj.accept(this, priority);
	}

	#writePop(obj, parent, p, front, frontSuffix = "")
	{
		if (parent == FuPriority.STATEMENT) {
			this.#startMethodCall(obj);
			this.write("pop()");
		}
		else {
			let klass = obj.type.asClassType();
			this.write("[](");
			this.#writeCollectionType(klass);
			this.write(" &");
			this.writeChar(p);
			this.write(") { ");
			this.writeType(klass.getElementType(), false);
			this.writeChar(32);
			this.write(front);
			this.write(" = ");
			this.writeChar(p);
			this.writeChar(46);
			this.write(front);
			this.write(frontSuffix);
			this.write("(); ");
			this.writeChar(p);
			this.write(".pop(); return ");
			this.write(front);
			this.write("; }(");
			this.#writeCollectionObject(obj, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
	}

	#writeBeginEnd(obj)
	{
		this.#startMethodCall(obj);
		this.write("begin(), ");
		this.#startMethodCall(obj);
		this.write("end()");
	}

	#writePtrRange(obj, index, count)
	{
		this.writeArrayPtrAdd(obj, index);
		this.write(", ");
		this.writeArrayPtrAdd(obj, index);
		this.write(" + ");
		count.accept(this, FuPriority.MUL);
	}

	#writeNotRawStringLiteral(obj, priority)
	{
		obj.accept(this, priority);
		if (obj instanceof FuLiteralString) {
			this.include("string_view");
			this.#usingStringViewLiterals = true;
			this.write("sv");
		}
	}

	#writeStringMethod(obj, name, method, args)
	{
		this.#writeNotRawStringLiteral(obj, FuPriority.PRIMARY);
		this.writeChar(46);
		this.write(name);
		this.writeStringMethodArgs(method, args);
	}

	#writeAllAnyContains(function_, obj, args)
	{
		this.include("algorithm");
		this.write("std::");
		this.write(function_);
		this.writeChar(40);
		this.#writeBeginEnd(obj);
		this.write(", ");
		if (args[0].type == null)
			args[0].accept(this, FuPriority.ARGUMENT);
		else
			this.writeCoerced(obj.type.asClassType().getElementType(), args[0], FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	#writeCollectionMethod(obj, name, args)
	{
		this.#startMethodCall(obj);
		this.write(name);
		this.writeChar(40);
		this.writeCoerced(obj.type.asClassType().getElementType(), args[0], FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	#writeWriteArgument(expr)
	{
		this.write(" << ");
		if ((expr.isIndexing() && (expr.type.id == FuId.BYTE_RANGE || expr.type.id == FuId.S_BYTE_RANGE)) || expr instanceof FuLiteralChar)
			this.writeCall("static_cast<int>", expr);
		else
			this.#writeToString(expr, FuPriority.MUL);
	}

	#writeWrite(args, newLine)
	{
		this.include("iostream");
		if (args.length == 1) {
			let interpolated;
			if ((interpolated = args[0]) instanceof FuInterpolatedString) {
				let uppercase = false;
				let hex = false;
				let flt = 71;
				let left = false;
				let precision = 6;
				for (const part of interpolated.parts) {
					if (part.prefix.length > 0) {
						this.write(" << ");
						this.visitLiteralString(part.prefix);
					}
					switch (part.format) {
					case 69:
					case 71:
					case 88:
						if (!uppercase) {
							this.write(" << std::uppercase");
							uppercase = true;
						}
						break;
					case 101:
					case 103:
					case 120:
						if (uppercase) {
							this.write(" << std::nouppercase");
							uppercase = false;
						}
						break;
					default:
						break;
					}
					switch (part.format) {
					case 69:
					case 101:
						if (flt != 69) {
							this.write(" << std::scientific");
							flt = 69;
						}
						break;
					case 70:
					case 102:
						if (flt != 70) {
							this.write(" << std::fixed");
							flt = 70;
						}
						break;
					case 88:
					case 120:
						if (!hex) {
							this.write(" << std::hex");
							hex = true;
						}
						break;
					default:
						if (hex) {
							this.write(" << std::dec");
							hex = false;
						}
						if (flt != 71) {
							this.write(" << std::defaultfloat");
							flt = 71;
						}
						break;
					}
					if (part.widthExpr != null) {
						let w = part.width;
						if (w < 0) {
							w = -w;
							if (!left) {
								left = true;
								this.write(" << std::left");
							}
						}
						else if (left) {
							left = false;
							this.write(" << std::right");
						}
						this.include("iomanip");
						this.write(" << std::setw(");
						this.visitLiteralLong(BigInt(w), FuPriority.ARGUMENT);
						this.writeChar(41);
					}
					let newPrecision = part.precision >= 0 ? part.precision : 6;
					if (newPrecision != precision) {
						precision = newPrecision;
						this.include("iomanip");
						this.write(" << std::setprecision(");
						this.visitLiteralLong(BigInt(precision), FuPriority.ARGUMENT);
						this.writeChar(41);
					}
					this.#writeWriteArgument(part.argument);
				}
				if (uppercase)
					this.write(" << std::nouppercase");
				if (hex)
					this.write(" << std::dec");
				if (flt != 71)
					this.write(" << std::defaultfloat");
				if (left)
					this.write(" << std::right");
				if (precision != 6)
					this.write(" << std::setprecision(6)");
				if (interpolated.suffix.length > 0) {
					this.write(" << ");
					if (newLine) {
						this.writeStringLiteralWithNewLine(interpolated.suffix);
						return;
					}
					this.visitLiteralString(interpolated.suffix);
				}
			}
			else {
				let literal;
				if (newLine && (literal = args[0]) instanceof FuLiteralString) {
					this.write(" << ");
					this.writeStringLiteralWithNewLine(literal.value);
					return;
				}
				else
					this.#writeWriteArgument(args[0]);
			}
		}
		if (newLine)
			this.write(" << '\\n'");
	}

	static #isStringPtrNotLiteral(expr)
	{
		return expr.type.id == FuId.STRING_PTR_TYPE && !(expr instanceof FuLiteralString);
	}

	#writeRegex(args, argIndex)
	{
		this.include("regex");
		this.write("std::regex(");
		let pattern = args[argIndex];
		if (GenCpp.#isStringPtrNotLiteral(pattern)) {
			this.writePostfix(pattern, ".data(), ");
			this.writePostfix(pattern, ".size()");
		}
		else
			pattern.accept(this, FuPriority.ARGUMENT);
		this.writeRegexOptions(args, ", std::regex::ECMAScript | ", " | ", "", "std::regex::icase", "std::regex::multiline", "std::regex::NOT_SUPPORTED_singleline");
		this.writeChar(41);
	}

	#writeRegexArgument(expr)
	{
		if (expr.type instanceof FuDynamicPtrType)
			expr.accept(this, FuPriority.ARGUMENT);
		else {
			this.writeChar(42);
			expr.accept(this, FuPriority.PRIMARY);
		}
	}

	#writeMathClampMaxMin(type, function_, args)
	{
		this.include("algorithm");
		this.write(function_);
		this.writeChar(40);
		let first = true;
		for (const arg of args) {
			if (!first)
				this.write(", ");
			first = false;
			if (arg.type == type || (type.id == FuId.INT_TYPE && (arg instanceof FuLiteralLong || this.isPromoted(arg))))
				arg.accept(this, FuPriority.ARGUMENT);
			else
				this.writeStaticCast(type, arg);
		}
		this.writeChar(41);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.LIST_CLEAR:
		case FuId.HASH_SET_CLEAR:
		case FuId.SORTED_SET_CLEAR:
		case FuId.DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
		case FuId.TEXT_WRITER_FLUSH:
			if (obj != null) {
				if (GenCpp.isReferenceTo(obj, FuId.BASE_PTR)) {
					this.writeName(method.parent);
					this.write("::");
				}
				else {
					obj.accept(this, FuPriority.PRIMARY);
					if (method.callType == FuCallType.STATIC)
						this.write("::");
					else
						this.writeMemberOp(obj, null);
				}
			}
			else if (this.currentMethod.id == FuId.MAIN) {
				this.write(method.parent.name);
				this.write("::");
			}
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeStaticCast(type, args[0]);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			this.writeEnumAsInt(obj, parent);
			break;
		case FuId.INT_TRY_PARSE:
		case FuId.N_INT_TRY_PARSE:
		case FuId.LONG_TRY_PARSE:
		case FuId.FLOAT_TRY_PARSE:
		case FuId.DOUBLE_TRY_PARSE:
			this.include("charconv");
			this.include("string_view");
			this.#numberTryParse = true;
			this.writeCall("FuNumber_TryParse", obj, args[0], args.length == 2 ? args[1] : null);
			break;
		case FuId.STRING_CONTAINS:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.#writeStringMethod(obj, "find", method, args);
			this.write(" != std::string::npos");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.STRING_ENDS_WITH:
			this.#writeStringMethod(obj, "ends_with", method, args);
			break;
		case FuId.STRING_INDEX_OF:
			this.write("static_cast<ptrdiff_t>(");
			this.#writeStringMethod(obj, "find", method, args);
			this.writeChar(41);
			break;
		case FuId.STRING_LAST_INDEX_OF:
			this.write("static_cast<ptrdiff_t>(");
			this.#writeStringMethod(obj, "rfind", method, args);
			this.writeChar(41);
			break;
		case FuId.STRING_REPLACE:
			this.#stringReplace = true;
			this.writeCall("FuString_Replace", obj, args[0], args[1]);
			break;
		case FuId.STRING_STARTS_WITH:
			this.#writeStringMethod(obj, "starts_with", method, args);
			break;
		case FuId.STRING_SUBSTRING:
			this.#writeStringMethod(obj, "substr", method, args);
			break;
		case FuId.STRING_TO_LOWER:
			this.#stringToLower = true;
			this.writeCall("FuString_ToLower", obj);
			break;
		case FuId.STRING_TO_UPPER:
			this.#stringToUpper = true;
			this.writeCall("FuString_ToUpper", obj);
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
		case FuId.ARRAY_BINARY_SEARCH_PART:
			this.include("algorithm");
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.write("std::lower_bound(");
			if (args.length == 1)
				this.#writeBeginEnd(obj);
			else
				this.#writePtrRange(obj, args[1], args[2]);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(") - ");
			this.writeArrayPtr(obj, FuPriority.MUL);
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.ARRAY_CONTAINS:
		case FuId.LIST_CONTAINS:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.#writeAllAnyContains("find", obj, args);
			this.write(" != ");
			this.#startMethodCall(obj);
			this.write("end()");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			this.include("algorithm");
			this.write("std::copy_n(");
			this.writeArrayPtrAdd(obj, args[0]);
			this.write(", ");
			args[3].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeArrayPtrAdd(args[1], args[2]);
			this.writeChar(41);
			break;
		case FuId.ARRAY_FILL_ALL:
			this.#writeCollectionMethod(obj, "fill", args);
			break;
		case FuId.ARRAY_FILL_PART:
			this.include("algorithm");
			this.write("std::fill_n(");
			this.writeArrayPtrAdd(obj, args[1]);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeCoerced(obj.type.asClassType().getElementType(), args[0], FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.ARRAY_SORT_ALL:
		case FuId.LIST_SORT_ALL:
			this.include("algorithm");
			this.write("std::sort(");
			this.#writeBeginEnd(obj);
			this.writeChar(41);
			break;
		case FuId.ARRAY_SORT_PART:
		case FuId.LIST_SORT_PART:
			this.include("algorithm");
			this.write("std::sort(");
			this.#writePtrRange(obj, args[0], args[1]);
			this.writeChar(41);
			break;
		case FuId.LIST_ADD:
			if (args.length == 0) {
				this.#startMethodCall(obj);
				this.write("emplace_back()");
			}
			else if (obj.type.asClassType().getElementType().id == FuId.STRING_STORAGE_TYPE) {
				this.#startMethodCall(obj);
				this.writeCall("emplace_back", args[0]);
			}
			else
				this.#writeCollectionMethod(obj, "push_back", args);
			break;
		case FuId.LIST_ADD_RANGE:
			this.#startMethodCall(obj);
			this.write("insert(");
			this.#startMethodCall(obj);
			this.write("end(), ");
			this.#writeBeginEnd(args[0]);
			this.writeChar(41);
			break;
		case FuId.LIST_ALL:
			this.#writeAllAnyContains("all_of", obj, args);
			break;
		case FuId.LIST_ANY:
			this.include("algorithm");
			this.#writeAllAnyContains("any_of", obj, args);
			break;
		case FuId.LIST_INDEX_OF:
			{
				let klass = obj.type.asClassType();
				this.write("[](const ");
				this.#writeCollectionType(klass);
				this.write(" &v, ");
				this.writeType(klass.getElementType(), false);
				this.include("algorithm");
				this.write(" value) { auto i = std::find(v.begin(), v.end(), value); return i == v.end() ? -1 : i - v.begin(); }(");
				this.#writeCollectionObject(obj, FuPriority.ARGUMENT);
				this.write(", ");
				this.writeCoerced(klass.getElementType(), args[0], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			break;
		case FuId.LIST_INSERT:
			this.#startMethodCall(obj);
			if (args.length == 1) {
				this.write("emplace(");
				this.writeArrayPtrAdd(obj, args[0]);
			}
			else if (obj.type.asClassType().getElementType().id == FuId.STRING_STORAGE_TYPE) {
				this.write("emplace(");
				this.writeArrayPtrAdd(obj, args[0]);
				this.write(", ");
				args[1].accept(this, FuPriority.ARGUMENT);
			}
			else {
				this.write("insert(");
				this.writeArrayPtrAdd(obj, args[0]);
				this.write(", ");
				this.writeCoerced(obj.type.asClassType().getElementType(), args[1], FuPriority.ARGUMENT);
			}
			this.writeChar(41);
			break;
		case FuId.LIST_LAST:
			this.#startMethodCall(obj);
			this.write("back()");
			break;
		case FuId.LIST_REMOVE_AT:
			this.#startMethodCall(obj);
			this.write("erase(");
			this.writeArrayPtrAdd(obj, args[0]);
			this.writeChar(41);
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.#startMethodCall(obj);
			this.write("erase(");
			this.#writePtrRange(obj, args[0], args[1]);
			this.writeChar(41);
			break;
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_CLEAR:
		case FuId.PRIORITY_QUEUE_CLEAR:
			this.#writeCollectionObject(obj, FuPriority.ASSIGN);
			this.write(" = {}");
			break;
		case FuId.QUEUE_DEQUEUE:
			this.#writePop(obj, parent, 113, "front");
			break;
		case FuId.QUEUE_ENQUEUE:
			this.writeMethodCall(obj, "push", args[0]);
			break;
		case FuId.QUEUE_PEEK:
			this.#startMethodCall(obj);
			this.write("front()");
			break;
		case FuId.STACK_PEEK:
			this.#startMethodCall(obj);
			this.write("top()");
			break;
		case FuId.STACK_POP:
			this.#writePop(obj, parent, 115, "top");
			break;
		case FuId.STACK_PUSH:
			this.#writeCollectionMethod(obj, "push", args);
			break;
		case FuId.PRIORITY_QUEUE_DEQUEUE:
			this.#writePop(obj, parent, 113, "top", "().get");
			break;
		case FuId.PRIORITY_QUEUE_ENQUEUE:
			this.writeMethodCall(obj, "emplace", args[0], args[1]);
			break;
		case FuId.PRIORITY_QUEUE_PEEK:
			this.#startMethodCall(obj);
			this.write("top().get()");
			break;
		case FuId.HASH_SET_ADD:
		case FuId.SORTED_SET_ADD:
			this.#writeCollectionMethod(obj, obj.type.asClassType().getElementType().id == FuId.STRING_STORAGE_TYPE && args[0].type.id == FuId.STRING_PTR_TYPE ? "emplace" : "insert", args);
			break;
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
			this.#writeCollectionMethod(obj, "contains", args);
			break;
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_REMOVE:
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_REMOVE:
			this.#startMethodCall(obj);
			this.write("erase(");
			this.writeStronglyCoerced(obj.type.asClassType().getKeyType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.DICTIONARY_ADD:
			this.writeIndexing(obj, args[0]);
			break;
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.#startMethodCall(obj);
			this.write("count(");
			this.writeStronglyCoerced(obj.type.asClassType().getKeyType(), args[0]);
			this.write(") != 0");
			if (parent > FuPriority.AND)
				this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE:
			this.#writeCollectionObject(obj, FuPriority.SHIFT);
			this.#writeWrite(args, false);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			this.#writeCollectionObject(obj, FuPriority.SHIFT);
			this.write(" << ");
			let literalChar;
			if ((literalChar = args[0]) instanceof FuLiteralChar && literalChar.value < 127)
				args[0].accept(this, FuPriority.MUL);
			else
				this.writeCall("static_cast<char>", args[0]);
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			let literalChar2;
			if ((literalChar2 = args[0]) instanceof FuLiteralChar && literalChar2.value < 127) {
				this.#writeCollectionObject(obj, FuPriority.SHIFT);
				this.write(" << ");
				args[0].accept(this, FuPriority.MUL);
			}
			else {
				this.write("if (");
				args[0].accept(this, FuPriority.REL);
				this.writeLine(" < 0x80)");
				this.writeChar(9);
				this.#writeCollectionObject(obj, FuPriority.SHIFT);
				this.write(" << ");
				this.writeCall("static_cast<char>", args[0]);
				this.writeCharLine(59);
				this.write("else if (");
				args[0].accept(this, FuPriority.REL);
				this.writeLine(" < 0x800)");
				this.writeChar(9);
				this.#writeCollectionObject(obj, FuPriority.SHIFT);
				this.write(" << static_cast<char>(0xc0 | ");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 6) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.AND);
				this.writeLine(" & 0x3f));");
				this.write("else if (");
				args[0].accept(this, FuPriority.REL);
				this.writeLine(" < 0x10000)");
				this.writeChar(9);
				this.#writeCollectionObject(obj, FuPriority.SHIFT);
				this.write(" << static_cast<char>(0xe0 | ");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 12) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 6 & 0x3f)) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.AND);
				this.writeLine(" & 0x3f));");
				this.writeLine("else");
				this.writeChar(9);
				this.#writeCollectionObject(obj, FuPriority.SHIFT);
				this.write(" << static_cast<char>(0xf0 | ");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 18) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 12 & 0x3f)) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.SHIFT);
				this.write(" >> 6 & 0x3f)) << static_cast<char>(0x80 | (");
				args[0].accept(this, FuPriority.AND);
				this.write(" & 0x3f))");
			}
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			this.#writeCollectionObject(obj, FuPriority.SHIFT);
			this.#writeWrite(args, true);
			break;
		case FuId.STRING_WRITER_CLEAR:
			this.include("string");
			this.#startMethodCall(obj);
			this.write("str(std::string())");
			break;
		case FuId.CONSOLE_READ_LINE:
			this.include("iostream");
			this.include("string");
			this.write("[] { std::string s; std::getline(std::cin, s); return s; }()");
			break;
		case FuId.CONSOLE_WRITE:
			this.write("std::cout");
			this.#writeWrite(args, false);
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.write("std::cout");
			this.#writeWrite(args, true);
			break;
		case FuId.STRING_WRITER_TO_STRING:
			this.#startMethodCall(obj);
			this.write("view()");
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.include("bit");
			this.write("std::bit_cast<");
			this.writeType(type, false);
			this.write(">(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			if (args[0] instanceof FuLiteral) {
				if (parent > FuPriority.ADD)
					this.writeChar(40);
				this.write("sizeof(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(") - 1");
				if (parent > FuPriority.ADD)
					this.writeChar(41);
			}
			else
				this.writeStringLength(args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.includeStdInt();
			this.write("reinterpret_cast<const uint8_t *>(");
			if (args[0] instanceof FuLiteral)
				args[0].accept(this, FuPriority.PRIMARY);
			else
				this.writePostfix(args[0], ".data()");
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			if (args[0] instanceof FuLiteral) {
				this.include("algorithm");
				this.write("std::copy_n(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", sizeof(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(") - 1, ");
				this.writeArrayPtrAdd(args[1], args[2]);
				this.writeChar(41);
			}
			else {
				this.writePostfix(args[0], ".copy(reinterpret_cast<char *>(");
				this.writeArrayPtrAdd(args[1], args[2]);
				this.write("), ");
				this.writePostfix(args[0], ".size())");
			}
			break;
		case FuId.U_T_F8_GET_STRING:
			this.include("string_view");
			this.write("std::string_view(reinterpret_cast<const char *>(");
			this.writeArrayPtrAdd(args[0], args[1]);
			this.write("), ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.include("cstdlib");
			this.write("std::getenv(");
			if (args[0].type.id == FuId.STRING_STORAGE_TYPE)
				this.writePostfix(args[0], ".c_str()");
			else if (args[0] instanceof FuLiteralString)
				args[0].accept(this, FuPriority.ARGUMENT);
			else {
				this.include("string");
				this.write("std::string(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(").c_str()");
			}
			this.writeChar(41);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.include("chrono");
			if (parent > FuPriority.MUL)
				this.writeChar(40);
			this.write("std::chrono::system_clock::now().time_since_epoch() / std::chrono::milliseconds(1)");
			if (parent > FuPriority.MUL)
				this.writeChar(41);
			break;
		case FuId.REGEX_COMPILE:
			this.#writeRegex(args, 0);
			break;
		case FuId.REGEX_IS_MATCH_STR:
		case FuId.REGEX_IS_MATCH_REGEX:
		case FuId.MATCH_FIND_STR:
		case FuId.MATCH_FIND_REGEX:
			this.write("std::regex_search(");
			if (args[0].type.id == FuId.STRING_STORAGE_TYPE)
				this.writePostfix(args[0], ".c_str()");
			else if (GenCpp.#isStringPtrNotLiteral(args[0]))
				this.#writeBeginEnd(args[0]);
			else
				args[0].accept(this, FuPriority.ARGUMENT);
			if (method.id == FuId.MATCH_FIND_STR || method.id == FuId.MATCH_FIND_REGEX) {
				this.write(", ");
				obj.accept(this, FuPriority.ARGUMENT);
			}
			this.write(", ");
			if (method.id == FuId.REGEX_IS_MATCH_REGEX)
				this.#writeRegexArgument(obj);
			else if (method.id == FuId.MATCH_FIND_REGEX)
				this.#writeRegexArgument(args[1]);
			else
				this.#writeRegex(args, 1);
			this.writeChar(41);
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.#startMethodCall(obj);
			this.writeCall("str", args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
		case FuId.JSON_ELEMENT_IS_OBJECT:
		case FuId.JSON_ELEMENT_IS_ARRAY:
		case FuId.JSON_ELEMENT_IS_STRING:
		case FuId.JSON_ELEMENT_IS_NUMBER:
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
		case FuId.JSON_ELEMENT_IS_NULL:
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			this.include("charconv");
			this.include("sstream");
			this.include("string_view");
			this.#numberTryParse = true;
			obj.accept(this, FuPriority.PRIMARY);
			if (method.callType == FuCallType.STATIC)
				this.write("::");
			else
				this.writeMemberOp(obj, null);
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_ABS:
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_NA_N:
		case FuId.MATH_LOG2:
		case FuId.MATH_ROUND:
		case FuId.MATH_SQRT:
			this.includeMath();
			this.write("std::");
			this.writeLowercase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_CEILING:
			this.includeMath();
			this.writeCall("std::ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
			this.#writeMathClampMaxMin(type, "std::clamp", args);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.includeMath();
			this.writeCall("std::fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_IS_INFINITY:
			this.includeMath();
			this.writeCall("std::isinf", args[0]);
			break;
		case FuId.MATH_MAX:
			this.#writeMathClampMaxMin(type, "(std::max)", args);
			break;
		case FuId.MATH_MIN:
			this.#writeMathClampMaxMin(type, "(std::min)", args);
			break;
		case FuId.MATH_TRUNCATE:
			this.includeMath();
			this.writeCall("std::trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeResource(name, length)
	{
		this.write("FuResource::");
		this.writeResourceName(name);
	}

	writeArrayPtr(expr, parent)
	{
		let klass;
		if (expr.type instanceof FuArrayStorageType || (expr.type instanceof FuStringType && !(expr instanceof FuLiteralString)))
			this.writePostfix(expr, ".data()");
		else if (expr.type instanceof FuDynamicPtrType)
			this.writePostfix(expr, ".get()");
		else if ((klass = expr.type) instanceof FuClassType && klass.class.id == FuId.LIST_CLASS) {
			this.#startMethodCall(expr);
			this.write("begin()");
		}
		else
			expr.accept(this, parent);
	}

	writeCoercedInternal(type, expr, parent)
	{
		if (type instanceof FuStorageType) {
		}
		else if (type instanceof FuDynamicPtrType) {
			const dynamic = type;
			let prefix;
			if (dynamic.unique && (prefix = expr) instanceof FuPrefixExpr) {
				console.assert(prefix.op == FuToken.NEW);
				let newClass = prefix.type;
				if (newClass.class.id == FuId.ARRAY_PTR_CLASS)
					this.#writeNewUniqueArray(true, newClass.getElementType(), prefix.inner);
				else
					this.#writeNewUnique(true, newClass);
				return;
			}
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			if (klass.class.id == FuId.STRING_CLASS) {
				if (expr.type.id == FuId.NULL_TYPE) {
					this.include("string_view");
					this.write("std::string_view()");
				}
				else
					expr.accept(this, parent);
				return;
			}
			if (klass.class.id == FuId.ARRAY_PTR_CLASS) {
				this.writeArrayPtr(expr, parent);
				return;
			}
			if (GenCpp.#isSharedPtr(expr)) {
				if (klass.class.id == FuId.REGEX_CLASS) {
					this.writeChar(38);
					expr.accept(this, FuPriority.PRIMARY);
				}
				else
					this.writePostfix(expr, ".get()");
				return;
			}
			if (expr.type instanceof FuClassType && !GenCpp.#isCppPtr(expr)) {
				this.writeChar(38);
				if (expr instanceof FuCallExpr) {
					this.write("static_cast<");
					this.#writeClassType(klass);
					this.writeCall(" &>", expr);
				}
				else
					expr.accept(this, FuPriority.PRIMARY);
				return;
			}
		}
		super.writeCoercedInternal(type, expr, parent);
	}

	writeSelectValues(type, expr)
	{
		let trueClass;
		let falseClass;
		if ((trueClass = expr.onTrue.type) instanceof FuClassType && (falseClass = expr.onFalse.type) instanceof FuClassType && !trueClass.class.isSameOrBaseOf(falseClass.class) && !falseClass.class.isSameOrBaseOf(trueClass.class)) {
			this.writeStaticCast(type, expr.onTrue);
			this.write(" : ");
			this.writeStaticCast(type, expr.onFalse);
		}
		else
			super.writeSelectValues(type, expr);
	}

	writeStringLength(expr)
	{
		this.write("std::ssize(");
		this.#writeNotRawStringLiteral(expr, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	#writeMatchProperty(expr, name)
	{
		this.#startMethodCall(expr.left);
		this.write(name);
		this.write("()");
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.include("iostream");
			this.write("std::cerr");
			break;
		case FuId.CONSOLE_OUT:
			this.include("iostream");
			this.write("std::cout");
			break;
		case FuId.LIST_COUNT:
		case FuId.QUEUE_COUNT:
		case FuId.STACK_COUNT:
		case FuId.PRIORITY_QUEUE_COUNT:
		case FuId.HASH_SET_COUNT:
		case FuId.SORTED_SET_COUNT:
		case FuId.DICTIONARY_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
		case FuId.ORDERED_DICTIONARY_COUNT:
			this.write("std::ssize(");
			this.#writeCollectionObject(expr.left, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.MATCH_START:
			this.#writeMatchProperty(expr, "position");
			break;
		case FuId.MATCH_END:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.#writeMatchProperty(expr, "position");
			this.write(" + ");
			this.#writeMatchProperty(expr, "length");
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.MATCH_LENGTH:
			this.#writeMatchProperty(expr, "length");
			break;
		case FuId.MATCH_VALUE:
			this.#writeMatchProperty(expr, "str");
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	#writeGtPtr(switchVar, expr, get)
	{
		this.write(">(");
		if (get) {
			this.writeExprOrSwitchValue(switchVar, expr, FuPriority.PRIMARY);
			this.write(".get()");
		}
		else
			this.writeExprOrSwitchValue(switchVar, expr, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	#writeDynamicCastConstPtr(klass, switchVar, expr)
	{
		this.write("dynamic_cast<const ");
		this.write(klass.symbol.name);
		this.write(" *");
		this.#writeGtPtr(switchVar, expr, GenCpp.#isSharedPtr(expr));
	}

	#writeIsVar(switchVar, expr, def, parent)
	{
		if (parent > FuPriority.ASSIGN)
			this.writeChar(40);
		this.writeName(def);
		this.write(" = ");
		let dynamic;
		if ((dynamic = def.type) instanceof FuDynamicPtrType) {
			this.write("std::dynamic_pointer_cast<");
			this.write(dynamic.class.name);
			this.#writeGtPtr(switchVar, expr, false);
		}
		else {
			this.write("dynamic_cast<");
			this.writeType(def.type, true);
			this.#writeGtPtr(switchVar, expr, GenCpp.#isSharedPtr(expr));
		}
		if (parent > FuPriority.ASSIGN)
			this.writeChar(41);
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.PLUS:
			if (expr.type.id == FuId.STRING_STORAGE_TYPE) {
				if (parent > FuPriority.ADD)
					this.writeChar(40);
				this.writeStronglyCoerced(expr.type, expr.left);
				this.write(" + ");
				this.writeStronglyCoerced(expr.type, expr.right);
				if (parent > FuPriority.ADD)
					this.writeChar(41);
				return;
			}
			break;
		case FuToken.EQUAL:
		case FuToken.NOT_EQUAL:
		case FuToken.GREATER:
			let str = GenCpp.isStringEmpty(expr);
			if (str != null) {
				if (expr.op != FuToken.EQUAL)
					this.writeChar(33);
				this.writePostfix(str, ".empty()");
				return;
			}
			break;
		case FuToken.ASSIGN:
			let length = GenCpp.isTrimSubstring(expr);
			if (length != null && expr.left.type.id == FuId.STRING_STORAGE_TYPE && parent == FuPriority.STATEMENT) {
				this.writeMethodCall(expr.left, "resize", length);
				return;
			}
			break;
		case FuToken.IS:
			if (expr.right instanceof FuSymbolReference) {
				const symbol = expr.right;
				if (parent == FuPriority.SELECT || (parent >= FuPriority.OR && parent <= FuPriority.MUL))
					this.write("!!");
				this.#writeDynamicCastConstPtr(symbol, false, expr.left);
				return;
			}
			else if (expr.right instanceof FuVar) {
				const def = expr.right;
				this.#writeIsVar(false, expr.left, def, parent);
				return;
			}
			else
				throw new Error();
		default:
			break;
		}
		super.visitBinaryExpr(expr, parent);
	}

	static #hasLambdaCapture(expr, lambda)
	{
		if (expr instanceof FuAggregateInitializer) {
			const init = expr;
			return init.items.some(item => GenCpp.#hasLambdaCapture(item, lambda));
		}
		else if (expr instanceof FuLiteral)
			return false;
		else if (expr instanceof FuInterpolatedString) {
			const interp = expr;
			return interp.parts.some(part => GenCpp.#hasLambdaCapture(part.argument, lambda));
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			if (symbol.left != null)
				return GenCpp.#hasLambdaCapture(symbol.left, lambda);
			let member;
			if ((member = symbol.symbol) instanceof FuMember)
				return !member.isStatic();
			return symbol.symbol instanceof FuVar && !lambda.encloses(symbol.symbol);
		}
		else if (expr instanceof FuUnaryExpr) {
			const unary = expr;
			return unary.inner != null && GenCpp.#hasLambdaCapture(unary.inner, lambda);
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			if (GenCpp.#hasLambdaCapture(binary.left, lambda))
				return true;
			return binary.op != FuToken.IS && GenCpp.#hasLambdaCapture(binary.right, lambda);
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			return GenCpp.#hasLambdaCapture(select.cond, lambda) || GenCpp.#hasLambdaCapture(select.onTrue, lambda) || GenCpp.#hasLambdaCapture(select.onFalse, lambda);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			return GenCpp.#hasLambdaCapture(call.method, lambda) || call.arguments_.some(arg => GenCpp.#hasLambdaCapture(arg, lambda));
		}
		else if (expr instanceof FuLambdaExpr) {
			const inner = expr;
			return GenCpp.#hasLambdaCapture(inner.body, lambda);
		}
		else
			throw new Error();
	}

	visitLambdaExpr(expr)
	{
		this.writeChar(91);
		if (GenCpp.#hasLambdaCapture(expr.body, expr))
			this.writeChar(38);
		this.write("](");
		if (expr.first.type instanceof FuOwningType || expr.first.type.id == FuId.STRING_STORAGE_TYPE) {
			this.write("const ");
			this.writeType(expr.first.type, false);
			this.write(" &");
		}
		else {
			this.writeType(expr.first.type, false);
			this.writeChar(32);
		}
		this.writeName(expr.first);
		this.write(") { ");
		this.writeTemporaries(expr.body);
		this.write("return ");
		expr.body.accept(this, FuPriority.ARGUMENT);
		this.write("; }");
	}

	writeUnreachable(statement)
	{
		this.include("cstdlib");
		this.write("std::");
		super.writeUnreachable(statement);
	}

	writeConst(konst)
	{
		this.write("static constexpr ");
		this.writeTypeAndName(konst);
		this.write(" = ");
		konst.value.accept(this, FuPriority.ARGUMENT);
		this.writeCharLine(59);
	}

	visitForeach(statement)
	{
		let element = statement.getVar();
		this.write("for (");
		let collectionType = statement.collection.type;
		if (collectionType.class.id == FuId.STRING_CLASS) {
			this.writeTypeAndName(element);
			this.write(" : ");
			this.#writeNotRawStringLiteral(statement.collection, FuPriority.ARGUMENT);
		}
		else {
			if (statement.count() == 2) {
				this.write("const auto &[");
				this.#writeCamelCaseNotKeyword(element.name);
				this.write(", ");
				this.#writeCamelCaseNotKeyword(statement.getValueVar().name);
				this.writeChar(93);
			}
			else {
				let owning;
				if ((owning = collectionType.getElementType()) instanceof FuOwningType) {
					if (collectionType.getElementType() instanceof FuDynamicPtrType || !(element.type instanceof FuReadWriteClassType))
						this.write("const ");
					this.writeType(owning, true);
					this.write(" &");
					this.#writeCamelCaseNotKeyword(element.name);
				}
				else
					this.writeTypeAndName(element);
			}
			this.write(" : ");
			if (collectionType.id == FuId.MAIN_ARGS_TYPE) {
				this.include("span");
				this.write("std::span(argv + 1, argc - 1)");
			}
			else
				this.#writeCollectionObject(statement.collection, FuPriority.ARGUMENT);
		}
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	embedIfWhileIsVar(expr, write)
	{
		let binary;
		let def;
		if ((binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.IS && (def = binary.right) instanceof FuVar) {
			if (write)
				this.writeType(def.type, true);
			return true;
		}
		return false;
	}

	visitLock(statement)
	{
		this.openBlock();
		this.write("const std::lock_guard<std::recursive_mutex> lock(");
		statement.lock.accept(this, FuPriority.ARGUMENT);
		this.writeLine(");");
		this.flattenBlock(statement.body);
		this.closeBlock();
	}

	writeStronglyCoerced(type, expr)
	{
		if (type.id == FuId.STRING_STORAGE_TYPE && GenCpp.#isStringPtrNotLiteral(expr))
			this.writeCall("std::string", expr);
		else {
			let call = GenCpp.isStringSubstring(expr);
			if (call != null && type.id == FuId.STRING_STORAGE_TYPE && (GenCpp.isUTF8GetString(call) ? call.arguments_[0] : call.method.left).type.id != FuId.STRING_STORAGE_TYPE) {
				this.write("std::string(");
				if (GenCpp.isUTF8GetString(call)) {
					this.write("reinterpret_cast<const char *>(");
					this.writeArrayPtrAdd(call.arguments_[0], call.arguments_[1]);
					this.write("), ");
					call.arguments_[2].accept(this, FuPriority.ARGUMENT);
				}
				else {
					this.writeArrayPtrAdd(call.method.left, call.arguments_[0]);
					this.write(", ");
					call.arguments_[1].accept(this, FuPriority.ARGUMENT);
				}
				this.writeChar(41);
			}
			else
				super.writeStronglyCoerced(type, expr);
		}
	}

	writeSwitchVar(expr)
	{
		if (expr.type.id == FuId.STRING_STORAGE_TYPE) {
			this.write("std::string fuSwitchValue{");
			expr.accept(this, FuPriority.ARGUMENT);
			this.writeChar(125);
		}
		else
			super.writeSwitchVar(expr);
	}

	writeSwitchCaseCond(switchVar, switchValue, value, parent)
	{
		let symbol;
		if ((symbol = value) instanceof FuSymbolReference && symbol.symbol instanceof FuClass)
			this.#writeDynamicCastConstPtr(symbol, switchVar, switchValue);
		else if (value instanceof FuVar) {
			const def = value;
			if (parent == FuPriority.ARGUMENT)
				this.writeType(def.type, true);
			this.#writeIsVar(switchVar, switchValue, def, parent);
		}
		else
			super.writeSwitchCaseCond(switchVar, switchValue, value, parent);
	}

	static #isIsVar(expr)
	{
		let binary;
		return (binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.IS && binary.right instanceof FuVar;
	}

	#hasVariables(statement)
	{
		if (statement instanceof FuVar)
			return true;
		else if (statement instanceof FuAssert) {
			const asrt = statement;
			return GenCpp.#isIsVar(asrt.cond);
		}
		else if (statement instanceof FuBlock || statement instanceof FuBreak || statement instanceof FuConst || statement instanceof FuContinue || statement instanceof FuLock || statement instanceof FuNative || statement instanceof FuThrow)
			return false;
		else if (statement instanceof FuIf) {
			const ifStatement = statement;
			return GenCpp.hasTemporaries(ifStatement.cond) && !GenCpp.#isIsVar(ifStatement.cond);
		}
		else if (statement instanceof FuLoop) {
			const loop = statement;
			return loop.cond != null && GenCpp.hasTemporaries(loop.cond);
		}
		else if (statement instanceof FuReturn) {
			const ret = statement;
			return ret.value != null && GenCpp.hasTemporaries(ret.value);
		}
		else if (statement instanceof FuSwitch) {
			const switch_ = statement;
			return GenCpp.hasTemporaries(switch_.value);
		}
		else if (statement instanceof FuExpr) {
			const expr = statement;
			return GenCpp.hasTemporaries(expr);
		}
		else
			throw new Error();
	}

	writeSwitchCaseBody(statements)
	{
		let block = false;
		let temporariesCount = this.currentTemporaries.length;
		for (const statement of statements) {
			if (!block && this.#hasVariables(statement)) {
				this.openBlock();
				block = true;
			}
			statement.acceptStatement(this);
		}
		if (block)
			this.trimTemporariesAndCloseBlock(temporariesCount);
	}

	visitSwitch(statement)
	{
		if (statement.isTypeMatching())
			this.writeSwitchAsIfsWithGoto(statement);
		else
			super.visitSwitch(statement);
	}

	writeException()
	{
		this.include("stdexcept");
		this.write("std::runtime_error");
	}

	writeThrowMessage(expr)
	{
		if (expr == null)
			this.write("\"\"");
		else if (GenCpp.#isStringPtrNotLiteral(expr))
			this.writeCall("std::string", expr);
		else
			expr.accept(this, FuPriority.ARGUMENT);
	}

	visitThrow(statement)
	{
		this.write("throw ");
		this.writeThrowArgument(statement);
		this.writeCharLine(59);
	}

	#openNamespace(namespace)
	{
		if (namespace.length == 0)
			return;
		this.writeNewLine();
		this.write("namespace ");
		this.writeLine(namespace);
		this.writeCharLine(123);
	}

	#closeNamespace(namespace)
	{
		if (namespace.length != 0)
			this.writeCharLine(125);
	}

	writeEnum(enu)
	{
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		this.write("enum class ");
		this.writeLine(enu.name);
		this.openBlock();
		enu.acceptValues(this);
		this.writeNewLine();
		this.indent--;
		this.writeLine("};");
		if (enu instanceof FuEnumFlags) {
			this.include("type_traits");
			this.#hasEnumFlags = true;
			this.write("FU_ENUM_FLAG_OPERATORS(");
			this.write(enu.name);
			this.writeCharLine(41);
		}
	}

	static #getConstructorVisibility(klass)
	{
		switch (klass.callType) {
		case FuCallType.STATIC:
			return FuVisibility.PRIVATE;
		case FuCallType.ABSTRACT:
			return FuVisibility.PROTECTED;
		default:
			return FuVisibility.PUBLIC;
		}
	}

	static #hasMembersOfVisibility(klass, visibility)
	{
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			let member;
			if ((member = symbol) instanceof FuMember && member.visibility == visibility)
				return true;
		}
		return false;
	}

	writeField(field)
	{
		this.writeDoc(field.documentation);
		this.writeVar(field);
		this.writeCharLine(59);
	}

	#writeParametersAndConst(method, defaultArguments)
	{
		this.writeParameters(method, defaultArguments);
		if (method.callType != FuCallType.STATIC && !method.isMutator())
			this.write(" const");
	}

	#writeDeclarations(klass, visibility, visibilityKeyword)
	{
		let constructor = GenCpp.#getConstructorVisibility(klass) == visibility;
		let destructor = visibility == FuVisibility.PUBLIC && (klass.hasSubclasses || klass.addsVirtualMethods());
		let trailingNative = visibility == FuVisibility.PRIVATE && klass.last instanceof FuNative;
		if (!constructor && !destructor && !trailingNative && !GenCpp.#hasMembersOfVisibility(klass, visibility))
			return;
		this.indent--;
		this.writeLine(visibilityKeyword);
		this.indent++;
		if (constructor) {
			if (klass.id == FuId.EXCEPTION_CLASS) {
				this.write("using ");
				if (klass.baseClass.name == "Exception")
					this.write("std::runtime_error::runtime_error");
				else {
					this.write(klass.baseClass.name);
					this.write("::");
					this.write(klass.baseClass.name);
				}
			}
			else {
				if (klass.constructor_ != null)
					this.writeDoc(klass.constructor_.documentation);
				this.write(klass.name);
				this.write("()");
				if (klass.callType == FuCallType.STATIC)
					this.write(" = delete");
				else if (!this.needsConstructor(klass))
					this.write(" = default");
			}
			this.writeCharLine(59);
		}
		if (destructor) {
			this.write("virtual ~");
			this.write(klass.name);
			this.writeLine("() = default;");
		}
		for (let symbol = klass.first; symbol != null; symbol = symbol.next) {
			if (symbol instanceof FuConst) {
				const konst = symbol;
				if (konst.visibility != visibility)
					continue;
				this.writeDoc(konst.documentation);
				this.writeConst(konst);
			}
			else if (symbol instanceof FuField) {
				const field = symbol;
				if (field.visibility == visibility)
					this.writeField(field);
			}
			else if (symbol instanceof FuMethod) {
				const method = symbol;
				if (method.visibility != visibility || method.id == FuId.MAIN)
					continue;
				this.writeMethodDoc(method);
				let pure = method.isPure();
				switch (method.callType) {
				case FuCallType.STATIC:
					this.write("static ");
					if (pure)
						this.write("constexpr ");
					break;
				case FuCallType.ABSTRACT:
				case FuCallType.VIRTUAL:
					this.write("virtual ");
					break;
				default:
					break;
				}
				this.writeTypeAndName(method);
				this.#writeParametersAndConst(method, true);
				switch (method.callType) {
				case FuCallType.ABSTRACT:
					this.write(" = 0");
					break;
				case FuCallType.OVERRIDE:
					this.write(" override");
					break;
				case FuCallType.SEALED:
					this.write(" final");
					break;
				default:
					break;
				}
				if (pure)
					this.writeBody(method);
				else
					this.writeCharLine(59);
			}
			else if (symbol instanceof FuNative) {
				const nat = symbol;
				let followingMember = nat.getFollowingMember();
				if (visibility == (followingMember != null ? followingMember.visibility : FuVisibility.PRIVATE))
					this.visitNative(nat);
			}
			else
				throw new Error();
		}
	}

	writeClassInternal(klass)
	{
		this.writeNewLine();
		this.writeDoc(klass.documentation);
		this.openClass(klass, klass.callType == FuCallType.SEALED ? " final" : "", " : public ");
		this.#writeDeclarations(klass, FuVisibility.PUBLIC, "public:");
		this.#writeDeclarations(klass, FuVisibility.PROTECTED, "protected:");
		this.#writeDeclarations(klass, FuVisibility.INTERNAL, "private: // internal");
		for (const name of Array.from(klass.cppFriends).sort()) {
			this.write("friend ");
			this.write(name);
			this.writeCharLine(59);
		}
		this.#writeDeclarations(klass, FuVisibility.PRIVATE, "private:");
		this.indent--;
		this.writeLine("};");
	}

	#writeConstructor(klass)
	{
		if (!this.needsConstructor(klass))
			return;
		this.write(klass.name);
		this.write("::");
		this.write(klass.name);
		this.writeLine("()");
		this.openBlock();
		this.writeConstructorBody(klass);
		this.closeBlock();
	}

	writeMethod(method)
	{
		if (method.callType == FuCallType.ABSTRACT || method.isPure())
			return;
		this.writeNewLine();
		if (method.id == FuId.MAIN) {
			if (method.parameters.count() == 1) {
				this.write("int main(int argc, char **argv)");
				let argsType = method.firstParameter().type;
				if (argsType.ptrTaken) {
					this.currentMethod = method;
					this.writeNewLine();
					this.openBlock();
					this.include("string_view");
					this.include("vector");
					this.write("std::vector<std::string_view> ");
					this.writeName(method.firstParameter());
					this.writeLine(" { argv + 1, argv + argc };");
					this.flattenBlock(method.body);
					this.closeBlock();
					this.currentMethod = null;
					return;
				}
			}
			else
				this.write("int main()");
		}
		else {
			this.writeType(method.type, true);
			this.writeChar(32);
			this.write(method.parent.name);
			this.write("::");
			this.#writeCamelCaseNotKeyword(method.name);
			this.#writeParametersAndConst(method, false);
		}
		this.writeBody(method);
	}

	#writeForwardClass(klass)
	{
		this.write("class ");
		this.write(klass.name);
		this.writeCharLine(59);
	}

	#writeResources(resources, define)
	{
		if (Object.keys(resources).length == 0)
			return;
		this.writeNewLine();
		this.writeLine("namespace");
		this.openBlock();
		this.writeLine("namespace FuResource");
		this.openBlock();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			if (!define)
				this.write("extern ");
			this.include("array");
			this.include("cstdint");
			this.write("const std::array<uint8_t, ");
			this.visitLiteralLong(BigInt(content.length), FuPriority.ARGUMENT);
			this.write("> ");
			this.writeResourceName(name);
			if (define) {
				this.writeLine(" = {");
				this.writeChar(9);
				this.writeBytes(content);
				this.write(" }");
			}
			this.writeCharLine(59);
		}
		this.closeBlock();
		this.closeBlock();
	}

	writeProgram(program, outputFile, namespace)
	{
		this.writtenTypes.clear();
		this.inHeaderFile = true;
		this.hasJsonElement = false;
		this.#hasPriorityQueue = false;
		this.#usingStringViewLiterals = false;
		this.#hasEnumFlags = false;
		this.#numberTryParse = false;
		this.#stringReplace = false;
		this.#stringToLower = false;
		this.#stringToUpper = false;
		this.openStringWriter();
		this.#openNamespace(namespace);
		this.writeRegexOptionsEnum(program);
		for (let type = program.first; type != null; type = type.next) {
			if (type instanceof FuClass) {
				const klass = type;
				this.#writeForwardClass(klass);
			}
			else if (type instanceof FuEnum) {
				const enu = type;
				this.writeEnum(enu);
			}
			else
				throw new Error();
		}
		for (const klass of program.classes)
			this.writeClass(klass, program);
		this.#closeNamespace(namespace);
		this.createHeaderFile(outputFile, ".hpp");
		if (this.#hasEnumFlags) {
			this.writeLine("#define FU_ENUM_FLAG_OPERATORS(T) \\");
			this.writeLine("\tinline constexpr T operator~(T a) { return static_cast<T>(~static_cast<std::underlying_type_t<T>>(a)); } \\");
			this.writeLine("\tinline constexpr T operator&(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) & static_cast<std::underlying_type_t<T>>(b)); } \\");
			this.writeLine("\tinline constexpr T operator|(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) | static_cast<std::underlying_type_t<T>>(b)); } \\");
			this.writeLine("\tinline constexpr T operator^(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) ^ static_cast<std::underlying_type_t<T>>(b)); } \\");
			this.writeLine("\tinline constexpr T &operator&=(T &a, T b) { return (a = a & b); } \\");
			this.writeLine("\tinline constexpr T &operator|=(T &a, T b) { return (a = a | b); } \\");
			this.writeLine("\tinline constexpr T &operator^=(T &a, T b) { return (a = a ^ b); }");
		}
		if (this.hasJsonElement)
			this.writeLine("class JsonElement;");
		this.closeStringWriter();
		this.closeFile();
		this.inHeaderFile = false;
		this.openStringWriter();
		this.#writeResources(program.resources, false);
		this.#openNamespace(namespace);
		for (const klass of program.classes) {
			this.#writeConstructor(klass);
			this.writeMethods(klass);
		}
		this.#writeResources(program.resources, true);
		this.#closeNamespace(namespace);
		if (this.#stringReplace) {
			this.include("string");
			this.include("string_view");
		}
		this.createImplementationFile(program, outputFile, ".hpp");
		if (this.#usingStringViewLiterals)
			this.writeLine("using namespace std::string_view_literals;");
		if (this.#numberTryParse) {
			this.writeNewLine();
			this.writeLine("template <class T, class... Args>");
			this.writeLine("bool FuNumber_TryParse(T &number, std::string_view s, Args... args)");
			this.openBlock();
			this.writeLine("const char *end = s.data() + s.size();");
			this.writeLine("auto result = std::from_chars(s.data(), end, number, args...);");
			this.writeLine("if (result.ec == std::errc{} && result.ptr == end)");
			this.writeLine("\treturn true;");
			this.writeLine("number = 0;");
			this.writeLine("return false;");
			this.closeBlock();
		}
		if (this.#stringReplace) {
			this.writeNewLine();
			this.writeLine("static std::string FuString_Replace(std::string_view s, std::string_view oldValue, std::string_view newValue)");
			this.openBlock();
			this.writeLine("std::string result;");
			this.writeLine("result.reserve(s.size());");
			this.writeLine("for (std::string_view::size_type i = 0;;) {");
			this.writeLine("\tauto j = s.find(oldValue, i);");
			this.writeLine("\tif (j == std::string::npos) {");
			this.writeLine("\t\tresult.append(s, i);");
			this.writeLine("\t\treturn result;");
			this.writeLine("\t}");
			this.writeLine("\tresult.append(s, i, j - i);");
			this.writeLine("\tresult.append(newValue);");
			this.writeLine("\ti = j + oldValue.size();");
			this.writeCharLine(125);
			this.closeBlock();
		}
		if (this.#stringToLower || this.#stringToUpper) {
			this.writeNewLine();
			this.writeLine("#ifdef _WIN32");
			this.writeNewLine();
			this.writeLine("#include <Windows.h>");
			this.writeNewLine();
			this.writeLine("static std::string FuString_Win32LCMap(std::string_view s, DWORD flags)");
			this.openBlock();
			this.writeLine("int size = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int) s.size(), nullptr, 0);");
			this.writeLine("std::wstring wide(size, 0);");
			this.writeLine("MultiByteToWideChar(CP_UTF8, 0, s.data(), (int) s.size(), wide.data(), size);");
			this.writeLine("size = LCMapStringEx(LOCALE_NAME_SYSTEM_DEFAULT, LCMAP_LINGUISTIC_CASING | flags, wide.data(), size, nullptr, 0, nullptr, nullptr, 0);");
			this.writeLine("std::wstring wideResult(size, 0);");
			this.writeLine("LCMapStringEx(LOCALE_NAME_SYSTEM_DEFAULT, LCMAP_LINGUISTIC_CASING | flags, wide.data(), wide.size(), wideResult.data(), size, nullptr, nullptr, 0);");
			this.writeLine("int resultSize = WideCharToMultiByte(CP_UTF8, 0, wideResult.data(), size, nullptr, 0, nullptr, nullptr);");
			this.writeLine("std::string result(resultSize, 0);");
			this.writeLine("WideCharToMultiByte(CP_UTF8, 0, wideResult.data(), size, result.data(), resultSize, nullptr, nullptr);");
			this.writeLine("return result;");
			this.closeBlock();
			if (this.#stringToLower) {
				this.writeNewLine();
				this.writeLine("static std::string FuString_ToLower(std::string_view s)");
				this.openBlock();
				this.writeLine("return FuString_Win32LCMap(s, LCMAP_LOWERCASE);");
				this.closeBlock();
			}
			if (this.#stringToUpper) {
				this.writeNewLine();
				this.writeLine("static std::string FuString_ToUpper(std::string_view s)");
				this.openBlock();
				this.writeLine("return FuString_Win32LCMap(s, LCMAP_UPPERCASE);");
				this.closeBlock();
			}
			this.writeNewLine();
			this.writeLine("#else");
			this.writeNewLine();
			this.writeLine("#include <unicode/unistr.h>");
			if (this.#stringToLower) {
				this.writeNewLine();
				this.writeLine("static std::string FuString_ToLower(std::string_view s)");
				this.openBlock();
				this.writeLine("std::string result;");
				this.writeLine("return icu::UnicodeString::fromUTF8(s).toLower().toUTF8String(result);");
				this.closeBlock();
			}
			if (this.#stringToUpper) {
				this.writeNewLine();
				this.writeLine("static std::string FuString_ToUpper(std::string_view s)");
				this.openBlock();
				this.writeLine("std::string result;");
				this.writeLine("return icu::UnicodeString::fromUTF8(s).toUpper().toUTF8String(result);");
				this.closeBlock();
			}
			this.writeNewLine();
			this.writeLine("#endif");
		}
		if (this.#hasPriorityQueue) {
			this.writeLine("template <class TElement, class TPriority>");
			this.writeLine("class FuPriorityQueueEntry");
			this.openBlock();
			this.writeLine("TPriority priority;");
			this.writeLine("TElement element;");
			this.indent--;
			this.writeLine("public:");
			this.indent++;
			this.writeLine("FuPriorityQueueEntry(const TElement &element, const TPriority &priority) : priority(priority), element(element) {}");
			this.writeLine("const TElement &get() const { return element; }");
			this.writeLine("bool operator<(const FuPriorityQueueEntry &that) const { return that.priority < priority; }");
			this.indent--;
			this.writeLine("};");
		}
		if (this.hasJsonElement) {
			for (const klass of program.system.jsonClasses)
				this.#writeForwardClass(klass);
			for (const klass of program.system.jsonClasses)
				this.writeClassInternal(klass);
			for (const klass of program.system.jsonClasses)
				this.writeMethods(klass);
		}
		this.closeStringWriter();
		this.closeFile();
	}
}

export class GenCs extends GenTyped
{
	#newArray;

	getTargetName()
	{
		return "C#";
	}

	startDocLine()
	{
		this.write("/// ");
	}

	writeDocPara(para, many)
	{
		if (many) {
			this.writeNewLine();
			this.write("/// <para>");
		}
		for (const inline of para.children) {
			if (inline instanceof FuDocText) {
				const text = inline;
				this.writeXmlDoc(text.text, false);
			}
			else if (inline instanceof FuDocCode) {
				const code = inline;
				switch (code.text) {
				case "true":
				case "false":
				case "null":
					this.write("<see langword=\"");
					this.write(code.text);
					this.write("\" />");
					break;
				default:
					this.write("<c>");
					this.writeXmlDoc(code.text, false);
					this.write("</c>");
					break;
				}
			}
			else if (inline instanceof FuDocLine) {
				this.writeNewLine();
				this.startDocLine();
			}
			else
				throw new Error();
		}
		if (many)
			this.write("</para>");
	}

	writeDocList(list)
	{
		this.writeNewLine();
		this.writeLine("/// <list type=\"bullet\">");
		for (const item of list.items) {
			this.write("/// <item>");
			this.writeDocPara(item, false);
			this.writeLine("</item>");
		}
		this.write("/// </list>");
	}

	writeDoc(doc)
	{
		if (doc == null)
			return;
		this.write("/// <summary>");
		this.writeDocPara(doc.summary, false);
		this.writeLine("</summary>");
		if (doc.details.length > 0) {
			this.write("/// <remarks>");
			if (doc.details.length == 1)
				this.writeDocBlock(doc.details[0], false);
			else {
				for (const block of doc.details)
					this.writeDocBlock(block, true);
			}
			this.writeLine("</remarks>");
		}
	}

	writeName(symbol)
	{
		let konst;
		if ((konst = symbol) instanceof FuConst && konst.inMethod != null) {
			this.write(konst.inMethod.name);
			this.writeChar(95);
			this.write(symbol.name);
			if (konst.inMethodIndex > 0)
				this.visitLiteralLong(BigInt(konst.inMethodIndex), FuPriority.PRIMARY);
			return;
		}
		this.write(symbol.name);
		switch (symbol.name) {
		case "as":
		case "await":
		case "catch":
		case "char":
		case "checked":
		case "decimal":
		case "delegate":
		case "event":
		case "explicit":
		case "extern":
		case "finally":
		case "fixed":
		case "goto":
		case "implicit":
		case "interface":
		case "is":
		case "lock":
		case "namespace":
		case "object":
		case "operator":
		case "out":
		case "params":
		case "private":
		case "readonly":
		case "ref":
		case "sbyte":
		case "sizeof":
		case "stackalloc":
		case "struct":
		case "try":
		case "typeof":
		case "ulong":
		case "unchecked":
		case "unsafe":
		case "using":
		case "volatile":
			this.writeChar(95);
			break;
		default:
			break;
		}
	}

	getLiteralChars()
	{
		return 0x10000;
	}

	#writeVisibility(visibility)
	{
		switch (visibility) {
		case FuVisibility.PRIVATE:
			break;
		case FuVisibility.INTERNAL:
			this.write("internal ");
			break;
		case FuVisibility.PROTECTED:
			this.write("protected ");
			break;
		case FuVisibility.PUBLIC:
			this.write("public ");
			break;
		default:
			throw new Error();
		}
	}

	#writeCallType(callType, sealedString)
	{
		switch (callType) {
		case FuCallType.STATIC:
			this.write("static ");
			break;
		case FuCallType.NORMAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.VIRTUAL:
			this.write("virtual ");
			break;
		case FuCallType.OVERRIDE:
			this.write("override ");
			break;
		case FuCallType.SEALED:
			this.write(sealedString);
			break;
		}
	}

	#writeElementType(elementType)
	{
		this.include("System.Collections.Generic");
		this.writeChar(60);
		this.writeType(elementType, false);
		this.writeChar(62);
	}

	writeType(type, promote)
	{
		if (type instanceof FuIntegerType) {
			switch (this.getTypeId(type, promote)) {
			case FuId.S_BYTE_RANGE:
				this.write("sbyte");
				break;
			case FuId.BYTE_RANGE:
				this.write("byte");
				break;
			case FuId.SHORT_RANGE:
				this.write("short");
				break;
			case FuId.U_SHORT_RANGE:
				this.write("ushort");
				break;
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
				this.write("int");
				break;
			case FuId.LONG_TYPE:
				this.write("long");
				break;
			default:
				throw new Error();
			}
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			switch (klass.class.id) {
			case FuId.STRING_CLASS:
				this.write("string");
				break;
			case FuId.ARRAY_PTR_CLASS:
			case FuId.ARRAY_STORAGE_CLASS:
				this.writeType(klass.getElementType(), false);
				this.write("[]");
				break;
			case FuId.LIST_CLASS:
			case FuId.QUEUE_CLASS:
			case FuId.STACK_CLASS:
			case FuId.HASH_SET_CLASS:
			case FuId.SORTED_SET_CLASS:
				this.write(klass.class.name);
				this.#writeElementType(klass.getElementType());
				break;
			case FuId.PRIORITY_QUEUE_CLASS:
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.include("System.Collections.Generic");
				this.write(klass.class.name);
				this.writeChar(60);
				this.writeType(klass.getKeyType(), false);
				this.write(", ");
				this.writeType(klass.getValueType(), false);
				this.writeChar(62);
				break;
			case FuId.TEXT_WRITER_CLASS:
			case FuId.STRING_WRITER_CLASS:
				this.include("System.IO");
				this.write(klass.class.name);
				break;
			case FuId.REGEX_CLASS:
			case FuId.MATCH_CLASS:
				this.include("System.Text.RegularExpressions");
				this.write(klass.class.name);
				break;
			case FuId.JSON_ELEMENT_CLASS:
				this.include("System.Text.Json");
				this.write("JsonElement");
				break;
			case FuId.LOCK_CLASS:
				this.write("object");
				break;
			default:
				this.write(klass.class.name);
				break;
			}
			if (type.nullable)
				this.writeChar(63);
		}
		else
			this.write(type.name);
	}

	writeMemberOp(left, symbol)
	{
		if (left.type != null && left.type.nullable)
			this.writeChar(33);
		this.writeChar(46);
	}

	writeIndexingInfix(collection)
	{
		if (collection.type.nullable)
			this.writeChar(33);
	}

	writeNewWithFields(type, init)
	{
		this.write("new ");
		this.writeType(type, false);
		this.writeObjectLiteral(init, " = ");
	}

	writeCoercedLiteral(type, expr)
	{
		let range;
		if (expr instanceof FuLiteralChar && (range = type) instanceof FuRangeType && range.max <= 0xff)
			this.writeStaticCast(type, expr);
		else {
			super.writeCoercedLiteral(type, expr);
			if (expr.type != null && expr.type.nullable && type != null && !type.nullable)
				this.writeChar(33);
		}
	}

	writeStaticCast(type, expr)
	{
		let unary;
		let literal;
		if ((unary = expr) instanceof FuPrefixExpr && unary.op == FuToken.TILDE && (literal = unary.inner) instanceof FuLiteralLong && (type.id == FuId.BYTE_RANGE || type.id == FuId.U_SHORT_RANGE))
			this.visitLiteralLong(literal.value ^ (type.id == FuId.BYTE_RANGE ? 0xffn : 0xffffn), FuPriority.PRIMARY);
		else {
			super.writeStaticCast(type, expr);
			if (expr.type.nullable && !type.nullable)
				this.writeChar(33);
		}
	}

	writeCoercedInternal(type, expr, parent)
	{
		super.writeCoercedInternal(type, expr, parent);
		if (expr.type.nullable && !type.nullable)
			this.writeChar(33);
	}

	isPromoted(expr)
	{
		return super.isPromoted(expr) || expr instanceof FuLiteralChar;
	}

	visitInterpolatedString(expr, parent)
	{
		if (expr.isToString(117)) {
			this.writeCall("char.ConvertFromUtf32", expr.parts[0].argument);
			return;
		}
		this.write("$\"");
		for (const part of expr.parts) {
			this.writeDoublingBraces(part.prefix);
			this.writeChar(123);
			if (part.format == 85 || part.format == 117)
				this.writeCall("char.ConvertFromUtf32", part.argument);
			else
				part.argument.accept(this, FuPriority.SELECT_COND);
			if (part.widthExpr != null) {
				this.writeChar(44);
				this.visitLiteralLong(BigInt(part.width), FuPriority.ARGUMENT);
			}
			if (part.format != 32 && part.format != 85 && part.format != 117) {
				this.writeChar(58);
				this.writeChar(part.format);
				if (part.precision >= 0)
					this.visitLiteralLong(BigInt(part.precision), FuPriority.ARGUMENT);
			}
			this.writeChar(125);
		}
		this.writeDoublingBraces(expr.suffix);
		this.writeChar(34);
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		if (elementType instanceof FuStorageType) {
			this.#newArray = true;
			this.write("Fu.NewArray(");
			lengthExpr.accept(this, FuPriority.ARGUMENT);
			this.write(", () => ");
			this.writeNewStorage(elementType);
			this.writeChar(41);
		}
		else {
			this.write("new ");
			this.writeType(elementType.getBaseType(), false);
			this.writeChar(91);
			lengthExpr.accept(this, FuPriority.ARGUMENT);
			this.writeChar(93);
			let array;
			while ((array = elementType) instanceof FuClassType && array.isArray()) {
				this.write("[]");
				elementType = array.getElementType();
			}
		}
	}

	writeNew(klass, parent)
	{
		this.write("new ");
		this.writeType(klass, false);
		this.write("()");
	}

	hasInitCode(def)
	{
		return false;
	}

	writeInitCode(def)
	{
	}

	writeResource(name, length)
	{
		this.write("FuResource.");
		this.writeResourceName(name);
	}

	writeStringLength(expr)
	{
		this.writePostfix(expr, ".Length");
	}

	writeArrayLength(expr, parent)
	{
		this.writePostfix(expr, ".Length");
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.include("System");
			this.write("Console.Error");
			break;
		case FuId.CONSOLE_OUT:
			this.include("System");
			this.write("Console.Out");
			break;
		case FuId.MATCH_START:
			this.writePostfix(expr.left, ".Index");
			break;
		case FuId.MATCH_END:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.writePostfix(expr.left, ".Index + ");
			this.writeStringLength(expr.left);
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.MATH_NA_N:
		case FuId.MATH_NEGATIVE_INFINITY:
		case FuId.MATH_POSITIVE_INFINITY:
			this.write("float.");
			this.write(expr.symbol.name);
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	#writeNotNullArgument(expr)
	{
		if (expr.type.nullable) {
			expr.accept(this, FuPriority.PRIMARY);
			this.writeChar(33);
		}
		else
			expr.accept(this, FuPriority.ARGUMENT);
	}

	#writeJsonElementIs(obj, name, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		this.writePostfix(obj, ".ValueKind == JsonValueKind.");
		this.write(name);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.ENUM_HAS_FLAG:
		case FuId.STRING_CONTAINS:
		case FuId.STRING_ENDS_WITH:
		case FuId.STRING_REPLACE:
		case FuId.STRING_STARTS_WITH:
		case FuId.STRING_SUBSTRING:
		case FuId.STRING_TO_LOWER:
		case FuId.STRING_TO_UPPER:
		case FuId.LIST_ADD_RANGE:
		case FuId.LIST_CLEAR:
		case FuId.LIST_CONTAINS:
		case FuId.LIST_COPY_TO:
		case FuId.LIST_INDEX_OF:
		case FuId.LIST_REMOVE_AT:
		case FuId.LIST_REMOVE_RANGE:
		case FuId.LIST_SORT_ALL:
		case FuId.QUEUE_CLEAR:
		case FuId.QUEUE_DEQUEUE:
		case FuId.QUEUE_PEEK:
		case FuId.STACK_CLEAR:
		case FuId.STACK_PEEK:
		case FuId.STACK_POP:
		case FuId.PRIORITY_QUEUE_CLEAR:
		case FuId.PRIORITY_QUEUE_DEQUEUE:
		case FuId.PRIORITY_QUEUE_PEEK:
		case FuId.HASH_SET_CLEAR:
		case FuId.HASH_SET_CONTAINS:
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_CLEAR:
		case FuId.SORTED_SET_CONTAINS:
		case FuId.SORTED_SET_REMOVE:
		case FuId.DICTIONARY_CLEAR:
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_REMOVE:
		case FuId.ORDERED_DICTIONARY_CLEAR:
		case FuId.ORDERED_DICTIONARY_CONTAINS_KEY:
		case FuId.ORDERED_DICTIONARY_REMOVE:
		case FuId.TEXT_WRITER_FLUSH:
		case FuId.CONSOLE_READ_LINE:
		case FuId.STRING_WRITER_TO_STRING:
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
		case FuId.CONVERT_TO_BASE64_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			if (obj != null) {
				obj.accept(this, FuPriority.PRIMARY);
				this.writeMemberOp(obj, null);
			}
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeStaticCast(type, args[0]);
			break;
		case FuId.ENUM_TO_INT:
			this.write("(int) ");
			obj.accept(this, FuPriority.PRIMARY);
			break;
		case FuId.INT_TRY_PARSE:
		case FuId.N_INT_TRY_PARSE:
		case FuId.LONG_TRY_PARSE:
		case FuId.FLOAT_TRY_PARSE:
		case FuId.DOUBLE_TRY_PARSE:
			this.writeType(obj.type, false);
			this.write(".TryParse(");
			this.#writeNotNullArgument(args[0]);
			if (args.length == 2) {
				let radix;
				if (!((radix = args[1]) instanceof FuLiteralLong) || radix.value != 16)
					this.notSupported(args[1], "Radix");
				this.include("System.Globalization");
				this.write(", NumberStyles.HexNumber, null");
			}
			this.write(", out ");
			obj.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.STRING_INDEX_OF:
		case FuId.STRING_LAST_INDEX_OF:
			obj.accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(obj, null);
			this.write(method.name);
			this.writeStringMethodArgs(method, args);
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
		case FuId.ARRAY_BINARY_SEARCH_PART:
			this.include("System");
			this.write("Array.BinarySearch(");
			this.#writeNotNullArgument(obj);
			this.write(", ");
			if (args.length == 3) {
				args[1].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				args[2].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
			}
			this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.ARRAY_CONTAINS:
			this.include("System.Linq");
			this.writeMethodCall(obj, "Contains", args[0]);
			break;
		case FuId.ARRAY_COPY_TO:
			this.include("System");
			this.write("Array.Copy(");
			this.#writeNotNullArgument(obj);
			this.write(", ");
			this.writeCoercedArgs(method, args);
			this.writeChar(41);
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			this.include("System");
			let literal;
			if ((literal = args[0]) instanceof FuLiteral && literal.isDefaultValue()) {
				this.write("Array.Clear(");
				this.#writeNotNullArgument(obj);
				if (args.length == 1) {
					this.write(", 0, ");
					this.writeArrayStorageLength(obj, FuPriority.ARGUMENT);
				}
			}
			else {
				this.write("Array.Fill(");
				this.#writeNotNullArgument(obj);
				this.write(", ");
				this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			}
			if (args.length == 3) {
				this.write(", ");
				args[1].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				args[2].accept(this, FuPriority.ARGUMENT);
			}
			this.writeChar(41);
			break;
		case FuId.ARRAY_SORT_ALL:
			this.include("System");
			this.writeCall("Array.Sort", obj);
			break;
		case FuId.ARRAY_SORT_PART:
			this.include("System");
			this.writeCall("Array.Sort", obj, args[0], args[1]);
			break;
		case FuId.LIST_ADD:
		case FuId.HASH_SET_ADD:
		case FuId.SORTED_SET_ADD:
			this.writeListAdd(obj, "Add", args);
			break;
		case FuId.LIST_ALL:
			this.writeMethodCall(obj, "TrueForAll", args[0]);
			break;
		case FuId.LIST_ANY:
			this.writeMethodCall(obj, "Exists", args[0]);
			break;
		case FuId.LIST_INSERT:
			this.writeListInsert(obj, "Insert", args);
			break;
		case FuId.LIST_LAST:
			this.writePostfix(obj, "[^1]");
			break;
		case FuId.QUEUE_ENQUEUE:
			this.writeListAdd(obj, "Enqueue", args);
			break;
		case FuId.STACK_PUSH:
			this.writeListAdd(obj, "Push", args);
			break;
		case FuId.LIST_SORT_PART:
			this.writePostfix(obj, ".Sort(");
			this.writeCoercedArgs(method, args);
			this.write(", null)");
			break;
		case FuId.PRIORITY_QUEUE_ENQUEUE:
			this.writePostfix(obj, ".Enqueue(");
			this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			this.write(", ");
			this.writeNotPromoted(obj.type.asClassType().getValueType(), args[1]);
			this.writeChar(41);
			break;
		case FuId.DICTIONARY_ADD:
			this.writePostfix(obj, ".Add(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeNewStorage(obj.type.asClassType().getValueType());
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE:
		case FuId.TEXT_WRITER_WRITE_LINE:
		case FuId.CONSOLE_WRITE:
		case FuId.CONSOLE_WRITE_LINE:
			if (method.id == FuId.CONSOLE_WRITE || method.id == FuId.CONSOLE_WRITE_LINE)
				this.include("System");
			obj.accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(obj, null);
			this.write(method.name);
			this.writeChar(40);
			if (args.length != 0) {
				if (args[0] instanceof FuLiteralChar) {
					this.write("(int) ");
					args[0].accept(this, FuPriority.PRIMARY);
				}
				else
					args[0].accept(this, FuPriority.ARGUMENT);
			}
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			this.writeCharMethodCall(obj, "Write", args[0]);
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			this.writePostfix(obj, ".Write(");
			let literalChar;
			if ((literalChar = args[0]) instanceof FuLiteralChar && literalChar.value < 0x10000)
				args[0].accept(this, FuPriority.ARGUMENT);
			else {
				this.include("System.Text");
				this.writeCall("new Rune", args[0]);
			}
			this.writeChar(41);
			break;
		case FuId.STRING_WRITER_CLEAR:
			this.writePostfix(obj, ".GetStringBuilder().Clear()");
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.include("System.Text");
			this.writeCall("Encoding.UTF8.GetByteCount", args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.include("System.Text");
			this.writeCall("Encoding.UTF8.GetBytes", args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.include("System.Text");
			this.write("Encoding.UTF8.GetBytes(");
			this.#writeNotNullArgument(args[0]);
			this.write(", 0, ");
			this.writePostfix(args[0], ".Length, ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_STRING:
			this.include("System.Text");
			this.write("Encoding.UTF8.GetString");
			this.writeInParentheses(args);
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.include("System");
			this.write("Environment.GetEnvironmentVariable");
			this.writeInParentheses(args);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.include("System");
			this.write("DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()");
			break;
		case FuId.REGEX_COMPILE:
			this.include("System.Text.RegularExpressions");
			this.write("new Regex");
			this.writeInParentheses(args);
			break;
		case FuId.REGEX_ESCAPE:
		case FuId.REGEX_IS_MATCH_STR:
		case FuId.REGEX_IS_MATCH_REGEX:
			this.include("System.Text.RegularExpressions");
			obj.accept(this, FuPriority.PRIMARY);
			this.writeChar(46);
			this.write(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATCH_FIND_STR:
			this.include("System.Text.RegularExpressions");
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = Regex.Match");
			this.writeInParentheses(args);
			this.write(").Success");
			break;
		case FuId.MATCH_FIND_REGEX:
			this.include("System.Text.RegularExpressions");
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			this.writeMethodCall(args[1], "Match", args[0]);
			this.write(").Success");
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writePostfix(obj, ".Groups[");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("].Value");
			break;
		case FuId.JSON_ELEMENT_PARSE:
			this.write("JsonDocument.Parse(");
			this.#writeNotNullArgument(args[0]);
			this.write(").RootElement");
			break;
		case FuId.JSON_ELEMENT_IS_OBJECT:
			this.#writeJsonElementIs(obj, "Object", parent);
			break;
		case FuId.JSON_ELEMENT_IS_ARRAY:
			this.#writeJsonElementIs(obj, "Array", parent);
			break;
		case FuId.JSON_ELEMENT_IS_STRING:
			this.#writeJsonElementIs(obj, "String", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NUMBER:
			this.#writeJsonElementIs(obj, "Number", parent);
			break;
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
			if (parent > FuPriority.COND_OR)
				this.writeChar(40);
			this.writePostfix(obj, ".ValueKind == JsonValueKind.True || ");
			this.writePostfix(obj, ".ValueKind == JsonValueKind.False");
			if (parent > FuPriority.COND_OR)
				this.writeChar(41);
			break;
		case FuId.JSON_ELEMENT_IS_NULL:
			this.#writeJsonElementIs(obj, "Null", parent);
			break;
		case FuId.JSON_ELEMENT_GET_OBJECT:
			this.include("System.Linq");
			this.writePostfix(obj, ".EnumerateObject().ToDictionary(p => p.Name, p => p.Value)");
			break;
		case FuId.JSON_ELEMENT_GET_ARRAY:
			this.include("System.Linq");
			this.writePostfix(obj, ".EnumerateArray().ToList()");
			break;
		case FuId.JSON_ELEMENT_GET_STRING:
			this.writePostfix(obj, ".GetString()!");
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_CEILING:
		case FuId.MATH_FUSED_MULTIPLY_ADD:
		case FuId.MATH_LOG2:
		case FuId.MATH_ROUND:
		case FuId.MATH_SQRT:
		case FuId.MATH_TRUNCATE:
			this.include("System");
			this.write("Math");
			if (!args.some(arg => arg.type.id == FuId.DOUBLE_TYPE))
				this.writeChar(70);
			this.writeChar(46);
			this.write(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_ABS:
		case FuId.MATH_CLAMP:
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			this.include("System");
			this.write("Math.");
			this.write(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_INFINITY:
		case FuId.MATH_IS_NA_N:
			this.write("double.");
			this.writeCall(method.name, args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeOpAssignRight(expr)
	{
		this.writeAssignRight(expr);
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
			if (parent > FuPriority.ASSIGN)
				this.writeChar(40);
			expr.left.accept(this, FuPriority.ASSIGN);
			this.writeChar(32);
			this.write(expr.getOpString());
			this.writeChar(32);
			this.writeAssignRight(expr);
			if (parent > FuPriority.ASSIGN)
				this.writeChar(41);
			break;
		default:
			super.visitBinaryExpr(expr, parent);
			break;
		}
	}

	visitLambdaExpr(expr)
	{
		this.writeName(expr.first);
		this.write(" => ");
		expr.body.accept(this, FuPriority.STATEMENT);
	}

	defineObjectLiteralTemporary(expr)
	{
	}

	defineIsVar(binary)
	{
	}

	writeAssert(statement)
	{
		if (statement.completesNormally()) {
			this.include("System.Diagnostics");
			this.write("Debug.Assert(");
			statement.cond.accept(this, FuPriority.ARGUMENT);
			if (statement.message != null) {
				this.write(", ");
				statement.message.accept(this, FuPriority.ARGUMENT);
			}
		}
		else {
			this.include("System");
			this.write("throw new NotImplementedException(");
			if (statement.message != null)
				statement.message.accept(this, FuPriority.ARGUMENT);
		}
		this.writeLine(");");
	}

	visitForeach(statement)
	{
		this.write("foreach (");
		let dict;
		if ((dict = statement.collection.type) instanceof FuClassType && dict.class.typeParameterCount == 2) {
			this.writeChar(40);
			this.writeTypeAndName(statement.getVar());
			this.write(", ");
			this.writeTypeAndName(statement.getValueVar());
			this.writeChar(41);
		}
		else
			this.writeTypeAndName(statement.getVar());
		this.write(" in ");
		statement.collection.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	visitLock(statement)
	{
		this.writeCall("lock ", statement.lock);
		this.writeChild(statement.body);
	}

	writeException()
	{
		this.include("System");
		this.write("Exception");
	}

	writeEnum(enu)
	{
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		if (enu instanceof FuEnumFlags) {
			this.include("System");
			this.writeLine("[Flags]");
		}
		this.writePublic(enu);
		this.write("enum ");
		this.writeLine(enu.name);
		this.openBlock();
		enu.acceptValues(this);
		this.writeNewLine();
		this.closeBlock();
	}

	writeRegexOptionsEnum(program)
	{
		if (program.regexOptionsEnum)
			this.include("System.Text.RegularExpressions");
	}

	writeConst(konst)
	{
		this.writeNewLine();
		this.writeDoc(konst.documentation);
		this.#writeVisibility(konst.visibility);
		this.write(konst.type instanceof FuArrayStorageType ? "static readonly " : "const ");
		this.writeTypeAndName(konst);
		this.write(" = ");
		this.writeCoercedExpr(konst.type, konst.value);
		this.writeCharLine(59);
	}

	writeField(field)
	{
		this.writeNewLine();
		this.writeDoc(field.documentation);
		this.#writeVisibility(field.visibility);
		if (field.type.isFinal() && !field.isAssignableStorage())
			this.write("readonly ");
		this.writeVar(field);
		if (!field.type.nullable && field.type instanceof FuClassType && (field.type.isFinal() ? field.value instanceof FuLiteralNull && !(field.type instanceof FuArrayStorageType) : field.value == null))
			this.write(" = null!");
		this.writeCharLine(59);
	}

	writeParameterDoc(param, first)
	{
		this.write("/// <param name=\"");
		this.writeName(param);
		this.write("\">");
		this.writeDocPara(param.documentation.summary, false);
		this.writeLine("</param>");
	}

	writeThrowsDoc(decl)
	{
		this.write("/// <exception cref=\"");
		this.writeExceptionClass(decl.symbol);
		this.write("\">");
		this.writeDocPara(decl.documentation.summary, false);
		this.writeLine("</exception>");
	}

	isShortMethod(method)
	{
		return method.body instanceof FuReturn;
	}

	writeMethod(method)
	{
		if (method.id == FuId.CLASS_TO_STRING && method.callType == FuCallType.ABSTRACT)
			return;
		this.writeNewLine();
		this.writeDoc(method.documentation);
		this.writeParametersAndThrowsDoc(method);
		this.#writeVisibility(method.visibility);
		if (method.id == FuId.CLASS_TO_STRING)
			this.write("override ");
		else
			this.#writeCallType(method.callType, "sealed override ");
		this.writeTypeAndName(method);
		this.writeParameters(method, method.id != FuId.MAIN);
		this.writeBody(method);
	}

	writeClass(klass, program)
	{
		this.writeNewLine();
		this.writeDoc(klass.documentation);
		this.writePublic(klass);
		this.#writeCallType(klass.callType, "sealed ");
		this.openClass(klass, "", " : ");
		if (this.needsConstructor(klass)) {
			if (klass.constructor_ != null) {
				this.writeDoc(klass.constructor_.documentation);
				this.#writeVisibility(klass.constructor_.visibility);
			}
			else
				this.write("internal ");
			this.write(klass.name);
			this.writeLine("()");
			this.openBlock();
			this.writeConstructorBody(klass);
			this.closeBlock();
		}
		else if (klass.id == FuId.EXCEPTION_CLASS) {
			this.writeExceptionConstructor(klass, "() { }");
			this.writeExceptionConstructor(klass, "(String message) : base(message) { }");
			this.writeExceptionConstructor(klass, "(String message, Exception innerException) : base(message, innerException) { }");
		}
		this.writeMembers(klass, true);
		this.closeBlock();
	}

	#writeLib()
	{
		if (this.#newArray) {
			this.include("System");
			this.writeNewLine();
			this.writeLine("static class Fu");
			this.openBlock();
			this.writeLine("public static T[] NewArray<T>(int size, Func<T> f)");
			this.openBlock();
			this.writeLine("T[] a = new T[size];");
			this.writeLine("for (int i = 0; i < size; i++)");
			this.writeLine("\ta[i] = f();");
			this.writeLine("return a;");
			this.closeBlock();
			this.closeBlock();
		}
	}

	#writeResources(resources)
	{
		this.writeNewLine();
		this.writeLine("static class FuResource");
		this.openBlock();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			this.write("internal static readonly byte[] ");
			this.writeResourceName(name);
			this.writeLine(" = {");
			this.writeChar(9);
			this.writeBytes(content);
			this.writeLine(" };");
		}
		this.closeBlock();
	}

	writeProgram(program, outputFile, namespace)
	{
		this.#newArray = false;
		this.openStringWriter();
		if (namespace.length != 0) {
			this.write("namespace ");
			this.writeLine(namespace);
			this.openBlock();
		}
		this.writeTopLevelNatives(program);
		this.writeTypes(program);
		this.#writeLib();
		if (Object.keys(program.resources).length > 0)
			this.#writeResources(program.resources);
		if (namespace.length != 0)
			this.closeBlock();
		this.createFile(null, outputFile);
		this.writeLine("#nullable enable");
		this.writeIncludes("using ", ";");
		this.closeStringWriter();
		this.closeFile();
	}
}

export class GenD extends GenCCppD
{
	#hasListInsert;
	#hasListRemoveAt;
	#hasQueueDequeue;
	#hasStackPop;
	#hasSortedDictionaryInsert;
	#hasSortedDictionaryFind;
	#bitConverter;

	getTargetName()
	{
		return "D";
	}

	startDocLine()
	{
		this.write("/// ");
	}

	writeDocPara(para, many)
	{
		if (many) {
			this.writeNewLine();
			this.startDocLine();
		}
		for (const inline of para.children) {
			if (inline instanceof FuDocText) {
				const text = inline;
				this.writeXmlDoc(text.text, false);
			}
			else if (inline instanceof FuDocCode) {
				const code = inline;
				this.writeChar(96);
				this.writeXmlDoc(code.text, false);
				this.writeChar(96);
			}
			else if (inline instanceof FuDocLine) {
				this.writeNewLine();
				this.startDocLine();
			}
			else
				throw new Error();
		}
		if (many)
			this.writeNewLine();
	}

	writeParameterDoc(param, first)
	{
		if (first) {
			this.startDocLine();
			this.writeLine("Params:");
		}
		this.startDocLine();
		this.writeName(param);
		this.write(" = ");
		this.writeDocPara(param.documentation.summary, false);
		this.writeNewLine();
	}

	writeThrowsDoc(decl)
	{
		this.write("/// Throws: ");
		this.writeExceptionClass(decl.symbol);
		this.writeChar(32);
		this.writeDocPara(decl.documentation.summary, false);
		this.writeNewLine();
	}

	writeDocList(list)
	{
		this.writeLine("///");
		this.writeLine("/// <ul>");
		for (const item of list.items) {
			this.write("/// <li>");
			this.writeDocPara(item, false);
			this.writeLine("</li>");
		}
		this.writeLine("/// </ul>");
		this.write("///");
	}

	writeDoc(doc)
	{
		if (doc == null)
			return;
		this.startDocLine();
		this.writeDocPara(doc.summary, false);
		this.writeNewLine();
		if (doc.details.length > 0) {
			this.startDocLine();
			if (doc.details.length == 1)
				this.writeDocBlock(doc.details[0], false);
			else {
				for (const block of doc.details)
					this.writeDocBlock(block, true);
			}
			this.writeNewLine();
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType) {
			this.write(symbol.name);
			return;
		}
		this.writeCamelCase(symbol.name);
		switch (symbol.name) {
		case "Abstract":
		case "Alias":
		case "Align":
		case "Asm":
		case "Assert":
		case "Auto":
		case "Body":
		case "Bool":
		case "Break":
		case "Byte":
		case "Case":
		case "Cast":
		case "Catch":
		case "Cdouble":
		case "Cent":
		case "Cfloat":
		case "Char":
		case "Class":
		case "Const":
		case "Continue":
		case "Creal":
		case "Dchar":
		case "Debug":
		case "Default":
		case "Delegate":
		case "Delete":
		case "Deprecated":
		case "Do":
		case "Double":
		case "Else":
		case "Enum":
		case "Export":
		case "Extern":
		case "False":
		case "Final":
		case "Finally":
		case "Float":
		case "For":
		case "Foreach":
		case "Foreach_reverse":
		case "Function":
		case "Goto":
		case "Idouble":
		case "If":
		case "IfLoat":
		case "Immutable":
		case "Import":
		case "In":
		case "Inout":
		case "Int":
		case "Interface":
		case "Invariant":
		case "Ireal":
		case "Is":
		case "Lazy":
		case "Long":
		case "Macro":
		case "Mixin":
		case "Module":
		case "New":
		case "Nothrow":
		case "Null":
		case "Out":
		case "Override":
		case "Package":
		case "Pragma":
		case "Private":
		case "Protected":
		case "Public":
		case "Pure":
		case "Real":
		case "Ref":
		case "Return":
		case "Scope":
		case "Shared":
		case "Short":
		case "Sizeof":
		case "Static":
		case "String":
		case "Struct":
		case "Super":
		case "Switch":
		case "Synchronized":
		case "Template":
		case "Throw":
		case "True":
		case "Try":
		case "Typeid":
		case "Typeof":
		case "Ubyte":
		case "Ucent":
		case "Uint":
		case "Ulong":
		case "Union":
		case "Unittest":
		case "Ushort":
		case "Version":
		case "Void":
		case "Wchar":
		case "While":
		case "With":
		case "alias":
		case "align":
		case "asm":
		case "auto":
		case "body":
		case "cast":
		case "catch":
		case "cdouble":
		case "cent":
		case "cfloat":
		case "char":
		case "creal":
		case "dchar":
		case "debug":
		case "delegate":
		case "delete":
		case "deprecated":
		case "export":
		case "extern":
		case "final":
		case "finally":
		case "foreach_reverse":
		case "function":
		case "goto":
		case "idouble":
		case "ifloat":
		case "immutable":
		case "import":
		case "in":
		case "inout":
		case "interface":
		case "invariant":
		case "ireal":
		case "lazy":
		case "macro":
		case "mixin":
		case "module":
		case "nothrow":
		case "out":
		case "package":
		case "pragma":
		case "private":
		case "pure":
		case "real":
		case "ref":
		case "scope":
		case "shared":
		case "sizeof":
		case "struct":
		case "super":
		case "synchronized":
		case "template":
		case "try":
		case "typeid":
		case "typeof":
		case "ubyte":
		case "ucent":
		case "uint":
		case "ulong":
		case "union":
		case "unittest":
		case "ushort":
		case "version":
		case "wchar":
		case "with":
		case "__FILE__":
		case "__FILE_FULL_PATH__":
		case "__MODULE__":
		case "__LINE__":
		case "__FUNCTION__":
		case "__PRETTY_FUNCTION__":
		case "__gshared":
		case "__traits":
		case "__vector":
		case "__parameters":
			this.writeChar(95);
			break;
		default:
			break;
		}
	}

	getLiteralChars()
	{
		return 0x10000;
	}

	#writeVisibility(visibility)
	{
		switch (visibility) {
		case FuVisibility.PRIVATE:
			this.write("private ");
			break;
		case FuVisibility.INTERNAL:
		case FuVisibility.PUBLIC:
			break;
		case FuVisibility.PROTECTED:
			this.write("protected ");
			break;
		default:
			throw new Error();
		}
	}

	#writeCallType(callType, sealedString)
	{
		switch (callType) {
		case FuCallType.STATIC:
			this.write("static ");
			break;
		case FuCallType.NORMAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.VIRTUAL:
			break;
		case FuCallType.OVERRIDE:
			this.write("override ");
			break;
		case FuCallType.SEALED:
			this.write(sealedString);
			break;
		}
	}

	static #isCreateWithNew(type)
	{
		let klass;
		if ((klass = type) instanceof FuClassType) {
			let stg;
			if ((stg = klass) instanceof FuStorageType)
				return stg.class.id != FuId.ARRAY_STORAGE_CLASS;
			return true;
		}
		return false;
	}

	static #isTransitiveConst(array)
	{
		while (!(array instanceof FuReadWriteClassType)) {
			let element;
			if (!((element = array.getElementType()) instanceof FuClassType))
				return true;
			if (element.class.id != FuId.ARRAY_PTR_CLASS)
				return false;
			array = element;
		}
		return false;
	}

	static #isJsonElementList(list)
	{
		let json;
		return (json = list.getElementType()) instanceof FuClassType && json.class.id == FuId.JSON_ELEMENT_CLASS;
	}

	static #isStructPtr(type)
	{
		let ptr;
		return (ptr = type) instanceof FuClassType && (ptr.class.id == FuId.LIST_CLASS || ptr.class.id == FuId.STACK_CLASS || ptr.class.id == FuId.QUEUE_CLASS) && !GenD.#isJsonElementList(ptr);
	}

	#writeElementType(type)
	{
		this.writeType(type, false);
		if (GenD.#isStructPtr(type))
			this.writeChar(42);
	}

	writeType(type, promote)
	{
		if (type instanceof FuIntegerType) {
			switch (this.getTypeId(type, promote)) {
			case FuId.S_BYTE_RANGE:
				this.write("byte");
				break;
			case FuId.BYTE_RANGE:
				this.write("ubyte");
				break;
			case FuId.SHORT_RANGE:
				this.write("short");
				break;
			case FuId.U_SHORT_RANGE:
				this.write("ushort");
				break;
			case FuId.INT_TYPE:
				this.write("int");
				break;
			case FuId.N_INT_TYPE:
				this.write("ptrdiff_t");
				break;
			case FuId.LONG_TYPE:
				this.write("long");
				break;
			default:
				throw new Error();
			}
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			switch (klass.class.id) {
			case FuId.STRING_CLASS:
				this.write("string");
				break;
			case FuId.ARRAY_PTR_CLASS:
			case FuId.ARRAY_STORAGE_CLASS:
				if (promote && GenD.#isTransitiveConst(klass)) {
					this.write("const(");
					this.#writeElementType(klass.getElementType());
					this.writeChar(41);
				}
				else
					this.#writeElementType(klass.getElementType());
				this.writeChar(91);
				let arrayStorage;
				if (klass.id != FuId.MAIN_ARGS_TYPE && (arrayStorage = klass) instanceof FuArrayStorageType)
					this.visitLiteralLong(BigInt(arrayStorage.length), FuPriority.ARGUMENT);
				this.writeChar(93);
				break;
			case FuId.LIST_CLASS:
			case FuId.STACK_CLASS:
				if (GenD.#isJsonElementList(klass)) {
					this.include("std.json");
					this.write("JSONValue[]");
				}
				else {
					this.include("std.container.array");
					this.write("Array!(");
					this.#writeElementType(klass.getElementType());
					this.writeChar(41);
				}
				break;
			case FuId.QUEUE_CLASS:
				this.include("std.container.dlist");
				this.write("DList!(");
				this.#writeElementType(klass.getElementType());
				this.writeChar(41);
				break;
			case FuId.HASH_SET_CLASS:
				this.write("bool[");
				this.#writeElementType(klass.getElementType());
				this.writeChar(93);
				break;
			case FuId.DICTIONARY_CLASS:
				this.#writeElementType(klass.getValueType());
				this.writeChar(91);
				this.writeType(klass.getKeyType(), false);
				this.writeChar(93);
				break;
			case FuId.SORTED_SET_CLASS:
				this.include("std.container.rbtree");
				this.write("RedBlackTree!(");
				this.#writeElementType(klass.getElementType());
				this.writeChar(41);
				break;
			case FuId.SORTED_DICTIONARY_CLASS:
				this.include("std.container.rbtree");
				this.include("std.typecons");
				this.write("RedBlackTree!(Tuple!(");
				this.#writeElementType(klass.getKeyType());
				this.write(", ");
				this.#writeElementType(klass.getValueType());
				this.write("), \"a[0] < b[0]\")");
				break;
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.include("std.typecons");
				this.write("Tuple!(Array!(");
				this.#writeElementType(klass.getValueType());
				this.write("), \"data\", size_t[");
				this.writeType(klass.getKeyType(), false);
				this.write("], \"dict\")");
				break;
			case FuId.TEXT_WRITER_CLASS:
				this.include("std.stdio");
				this.write("File");
				break;
			case FuId.REGEX_CLASS:
				this.include("std.regex");
				this.write("Regex!char");
				break;
			case FuId.MATCH_CLASS:
				this.include("std.regex");
				this.write("Captures!string");
				break;
			case FuId.JSON_ELEMENT_CLASS:
				this.include("std.json");
				this.write("JSONValue");
				break;
			case FuId.LOCK_CLASS:
				this.write("Object");
				break;
			default:
				this.write(klass.class.name);
				break;
			}
		}
		else
			this.write(type.name);
	}

	writeTypeAndName(value)
	{
		this.writeType(value.type, true);
		if (GenD.#isStructPtr(value.type))
			this.writeChar(42);
		this.writeChar(32);
		this.writeName(value);
	}

	visitAggregateInitializer(expr)
	{
		this.write("[ ");
		this.writeCoercedLiterals(expr.type.asClassType().getElementType(), expr.items);
		this.write(" ]");
	}

	writeStaticCast(type, expr)
	{
		this.write("cast(");
		this.writeType(type, false);
		this.write(") ");
		this.getStaticCastInner(type, expr).accept(this, FuPriority.PRIMARY);
	}

	writeInterpolatedStringArg(part)
	{
		if (part.format == 85 || part.format == 117) {
			this.write("cast(dchar) ");
			part.argument.accept(this, FuPriority.PRIMARY);
		}
		else
			super.writeInterpolatedStringArg(part);
	}

	visitInterpolatedString(expr, parent)
	{
		this.include("std.format");
		this.write("format(");
		this.writePrintf(expr, false);
	}

	writeStorageInit(def)
	{
		this.write(" = ");
		this.writeNewStorage(def.type);
	}

	writeVarInit(def)
	{
		if (def.type instanceof FuArrayStorageType)
			return;
		super.writeVarInit(def);
	}

	hasInitCode(def)
	{
		if (def.value != null && !(def.value instanceof FuLiteral))
			return true;
		let type = def.type;
		let array;
		if ((array = type) instanceof FuArrayStorageType) {
			let innerArray;
			while ((innerArray = array.getElementType()) instanceof FuArrayStorageType)
				array = innerArray;
			type = array.getElementType();
		}
		return type instanceof FuStorageType;
	}

	writeInitField(field)
	{
		this.writeInitCode(field);
	}

	writeInitCode(def)
	{
		if (!this.hasInitCode(def))
			return;
		let array;
		if ((array = def.type) instanceof FuArrayStorageType) {
			let nesting = 0;
			let innerArray;
			while ((innerArray = array.getElementType()) instanceof FuArrayStorageType) {
				this.openLoop("size_t", nesting++, array.length);
				array = innerArray;
			}
			let klass;
			if ((klass = array.getElementType()) instanceof FuStorageType) {
				this.openLoop("size_t", nesting++, array.length);
				this.writeArrayElement(def, nesting);
				this.write(" = ");
				this.writeNew(klass, FuPriority.ARGUMENT);
				this.writeCharLine(59);
			}
			while (--nesting >= 0)
				this.closeBlock();
		}
		else {
			let klass;
			if ((klass = def.type) instanceof FuReadWriteClassType) {
				switch (klass.class.id) {
				case FuId.STRING_CLASS:
				case FuId.ARRAY_PTR_CLASS:
				case FuId.ARRAY_STORAGE_CLASS:
				case FuId.HASH_SET_CLASS:
				case FuId.DICTIONARY_CLASS:
				case FuId.SORTED_DICTIONARY_CLASS:
				case FuId.ORDERED_DICTIONARY_CLASS:
				case FuId.REGEX_CLASS:
				case FuId.MATCH_CLASS:
				case FuId.LOCK_CLASS:
					break;
				default:
					if (def.parent instanceof FuClass) {
						this.writeName(def);
						this.write(" = ");
						if (def.value == null)
							this.writeNew(klass, FuPriority.ARGUMENT);
						else
							this.writeCoercedExpr(def.type, def.value);
						this.writeCharLine(59);
					}
					super.writeInitCode(def);
					break;
				}
			}
		}
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.write("new ");
		this.writeType(elementType, false);
		this.writeChar(91);
		lengthExpr.accept(this, FuPriority.ARGUMENT);
		this.writeChar(93);
	}

	#writeStaticInitializer(type)
	{
		this.writeChar(40);
		this.writeType(type, false);
		this.write(").init");
	}

	writeNew(klass, parent)
	{
		if (GenD.#isCreateWithNew(klass)) {
			this.write("new ");
			this.writeType(klass, false);
			if (parent == FuPriority.PRIMARY)
				this.write("()");
		}
		else
			this.#writeStaticInitializer(klass);
	}

	writeResource(name, length)
	{
		this.write("FuResource.");
		this.writeResourceName(name);
	}

	writeStringLength(expr)
	{
		this.writePostfix(expr, ".length");
	}

	#writeClassReference(expr, priority = FuPriority.PRIMARY)
	{
		if (GenD.#isStructPtr(expr.type)) {
			this.write("(*");
			expr.accept(this, priority);
			this.writeChar(41);
		}
		else
			expr.accept(this, priority);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.write("stderr");
			break;
		case FuId.CONSOLE_OUT:
			this.write("stdout");
			break;
		case FuId.LIST_COUNT:
		case FuId.STACK_COUNT:
		case FuId.HASH_SET_COUNT:
		case FuId.SORTED_SET_COUNT:
		case FuId.DICTIONARY_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
			this.writeStringLength(expr.left);
			break;
		case FuId.QUEUE_COUNT:
			this.include("std.range");
			this.#writeClassReference(expr.left);
			this.write("[].walkLength");
			break;
		case FuId.MATCH_START:
			this.writePostfix(expr.left, ".pre.length");
			break;
		case FuId.MATCH_END:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.writePostfix(expr.left, ".pre.length + ");
			this.writePostfix(expr.left, ".hit.length");
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.MATCH_LENGTH:
			this.writePostfix(expr.left, ".hit.length");
			break;
		case FuId.MATCH_VALUE:
			this.writePostfix(expr.left, ".hit");
			break;
		case FuId.MATH_NA_N:
			this.write("double.nan");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.write("-double.infinity");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.write("double.infinity");
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	#writeTryParseAssign(obj, args)
	{
		obj.accept(this, FuPriority.ASSIGN);
		this.write(" = ");
		this.include("std.conv");
		this.writePostfix(args[0], ".to!");
		this.writeType(obj.type, false);
		if (args.length == 2) {
			this.writeChar(40);
			args[1].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
	}

	writeTryParseStatement(call, onParsed, onFailure)
	{
		this.write("try ");
		this.openBlock();
		this.#writeTryParseAssign(call.method.left, call.arguments_);
		this.endStatement();
		this.endTryParse(call, onParsed, "catch (ConvException e_) ", onFailure);
	}

	#writeWrite(args, newLine)
	{
		this.include("std.stdio");
		if (args.length == 0)
			this.write("writeln()");
		else {
			let interpolated;
			if ((interpolated = args[0]) instanceof FuInterpolatedString) {
				this.write(newLine ? "writefln(" : "writef(");
				this.writePrintf(interpolated, false);
			}
			else
				this.writeCall(newLine ? "writeln" : "write", args[0]);
		}
	}

	#writeSlice(obj, offset, length)
	{
		this.#writeClassReference(obj, FuPriority.PRIMARY);
		this.writeChar(91);
		if (!offset.isLiteralZero() || length != null) {
			offset.accept(this, FuPriority.ARGUMENT);
			this.write(" .. ");
			if (length == null)
				this.writeChar(36);
			else if (offset instanceof FuLiteralLong)
				this.writeAdd(offset, length);
			else {
				this.write("$][0 .. ");
				length.accept(this, FuPriority.ARGUMENT);
			}
		}
		this.writeChar(93);
	}

	#writeInsertedArg(type, args, index = 0)
	{
		if (args.length <= index) {
			let klass = type;
			this.writeNew(klass, FuPriority.ARGUMENT);
		}
		else
			this.writeCoercedExpr(type, args[index]);
		this.writeChar(41);
	}

	#writeJsonElementIs(obj, name, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		this.writePostfix(obj, ".type == JSONType.");
		this.write(name);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.LIST_CLEAR:
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_CLEAR:
		case FuId.HASH_SET_REMOVE:
		case FuId.DICTIONARY_REMOVE:
		case FuId.TEXT_WRITER_FLUSH:
			if (obj != null) {
				if (GenD.isReferenceTo(obj, FuId.BASE_PTR))
					this.write("super.");
				else {
					this.#writeClassReference(obj);
					this.writeChar(46);
				}
			}
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeStaticCast(type, args[0]);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			obj.accept(this, parent);
			break;
		case FuId.INT_TRY_PARSE:
		case FuId.N_INT_TRY_PARSE:
		case FuId.LONG_TRY_PARSE:
		case FuId.FLOAT_TRY_PARSE:
		case FuId.DOUBLE_TRY_PARSE:
			this.include("std.conv");
			this.write("() { try { ");
			this.#writeTryParseAssign(obj, args);
			this.write("; return true; } catch (ConvException e_) { ");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = 0; return false; } }()");
			break;
		case FuId.STRING_CONTAINS:
			this.include("std.algorithm");
			this.writeMethodCall(obj, "canFind", args[0]);
			break;
		case FuId.STRING_ENDS_WITH:
			this.include("std.string");
			this.writeMethodCall(obj, "endsWith", args[0]);
			break;
		case FuId.STRING_INDEX_OF:
			this.include("std.string");
			this.writeMethodCall(obj, "indexOf", args[0], args.length == 2 ? args[1] : null);
			break;
		case FuId.STRING_LAST_INDEX_OF:
			this.include("std.string");
			this.writeMethodCall(obj, "lastIndexOf", args[0]);
			break;
		case FuId.STRING_REPLACE:
			this.include("std.string");
			this.writeMethodCall(obj, "replace", args[0], args[1]);
			break;
		case FuId.STRING_STARTS_WITH:
			this.include("std.string");
			this.writeMethodCall(obj, "startsWith", args[0]);
			break;
		case FuId.STRING_SUBSTRING:
			this.#writeSlice(obj, args[0], args.length == 2 ? args[1] : null);
			break;
		case FuId.STRING_TO_LOWER:
			this.include("std.uni");
			this.writePostfix(obj, ".toLower()");
			break;
		case FuId.STRING_TO_UPPER:
			this.include("std.uni");
			this.writePostfix(obj, ".toUpper()");
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
		case FuId.ARRAY_BINARY_SEARCH_PART:
			this.include("std.range");
			this.write("() { size_t fubegin = ");
			if (args.length == 3)
				args[1].accept(this, FuPriority.ARGUMENT);
			else
				this.writeChar(48);
			this.write("; auto fusearch = ");
			this.#writeClassReference(obj);
			this.writeChar(91);
			if (args.length == 3) {
				this.write("fubegin .. fubegin + ");
				args[2].accept(this, FuPriority.ADD);
			}
			this.write("].assumeSorted.trisect(");
			this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			this.write("); return fusearch[1].length ? fubegin + fusearch[0].length : -1; }()");
			break;
		case FuId.ARRAY_CONTAINS:
		case FuId.LIST_CONTAINS:
			this.include("std.algorithm");
			this.#writeClassReference(obj);
			this.writeCall("[].canFind", args[0]);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			this.include("std.algorithm");
			this.#writeSlice(obj, args[0], args[3]);
			this.write(".copy(");
			this.#writeSlice(args[1], args[2], null);
			this.writeChar(41);
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			this.include("std.algorithm");
			if (args.length == 3)
				this.#writeSlice(obj, args[1], args[2]);
			else {
				this.#writeClassReference(obj);
				this.write("[]");
			}
			this.write(".fill(");
			this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.ARRAY_SORT_ALL:
		case FuId.ARRAY_SORT_PART:
		case FuId.LIST_SORT_ALL:
		case FuId.LIST_SORT_PART:
			this.include("std.algorithm");
			if (args.length == 2)
				this.#writeSlice(obj, args[0], args[1]);
			else {
				this.#writeClassReference(obj);
				this.write("[]");
			}
			this.write(".sort");
			break;
		case FuId.LIST_ADD:
		case FuId.QUEUE_ENQUEUE:
			this.writePostfix(obj, ".insertBack(");
			this.#writeInsertedArg(obj.type.asClassType().getElementType(), args);
			break;
		case FuId.LIST_ADD_RANGE:
			this.#writeClassReference(obj);
			this.write(" ~= ");
			this.#writeClassReference(args[0]);
			this.write("[]");
			break;
		case FuId.LIST_ALL:
			this.include("std.algorithm");
			this.#writeClassReference(obj);
			this.writeCall("[].all!", args[0]);
			break;
		case FuId.LIST_ANY:
			this.include("std.algorithm");
			this.#writeClassReference(obj);
			this.writeCall("[].any!", args[0]);
			break;
		case FuId.LIST_INSERT:
			if (obj.isSimple()) {
				this.writePostfix(obj, ".insertAfter((*");
				this.writePostfix(obj, ")[0 .. ");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write("], ");
				this.#writeInsertedArg(obj.type.asClassType().getElementType(), args, 1);
			}
			else {
				this.#hasListInsert = true;
				this.writePostfix(obj, ".insertInPlace(");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.#writeInsertedArg(obj.type.asClassType().getElementType(), args, 1);
			}
			break;
		case FuId.LIST_LAST:
			this.writePostfix(obj, ".back");
			break;
		case FuId.LIST_REMOVE_AT:
		case FuId.LIST_REMOVE_RANGE:
			if (obj.isSimple() && args[0].isSimple()) {
				this.writePostfix(obj, ".linearRemove((*");
				this.writePostfix(obj, ")[");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(" .. ");
				if (method.id == FuId.LIST_REMOVE_AT) {
					this.startAdd(args[0]);
					this.writeChar(49);
				}
				else
					this.writeAdd(args[0], args[1]);
				this.write("])");
			}
			else {
				this.#hasListRemoveAt = true;
				this.writePostfix(obj, ".removeAt");
				this.writeInParentheses(args);
			}
			break;
		case FuId.LIST_INDEX_OF:
			this.include("std.algorithm");
			this.#writeClassReference(obj);
			this.writeCall("[].countUntil", args[0]);
			break;
		case FuId.QUEUE_DEQUEUE:
			this.#writeClassReference(obj);
			if (parent == FuPriority.STATEMENT)
				this.write(".removeFront");
			else {
				this.#hasQueueDequeue = true;
				this.include("std.container.dlist");
				this.write(".dequeue()");
			}
			break;
		case FuId.QUEUE_PEEK:
			this.writePostfix(obj, ".front");
			break;
		case FuId.STACK_PEEK:
			this.writePostfix(obj, ".back");
			break;
		case FuId.STACK_PUSH:
			this.#writeClassReference(obj);
			this.write(" ~= ");
			this.writeCoercedExpr(obj.type.asClassType().getElementType(), args[0]);
			break;
		case FuId.STACK_POP:
			this.#writeClassReference(obj);
			if (parent == FuPriority.STATEMENT)
				this.write(".removeBack");
			else {
				this.#hasStackPop = true;
				this.write(".pop()");
			}
			break;
		case FuId.HASH_SET_ADD:
			this.writePostfix(obj, ".require(");
			this.writeCoercedExpr(obj.type.asClassType().getElementType(), args[0]);
			this.write(", true)");
			break;
		case FuId.HASH_SET_CLEAR:
		case FuId.SORTED_SET_CLEAR:
		case FuId.DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
			this.writePostfix(obj, ".clear()");
			break;
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
		case FuId.DICTIONARY_CONTAINS_KEY:
			this.writeContains(obj, args[0], parent);
			break;
		case FuId.SORTED_SET_ADD:
			this.writePostfix(obj, ".insert(");
			this.#writeInsertedArg(obj.type.asClassType().getElementType(), args, 0);
			break;
		case FuId.SORTED_SET_REMOVE:
			this.writeMethodCall(obj, "removeKey", args[0]);
			break;
		case FuId.DICTIONARY_ADD:
			if (obj.type.asClassType().class.id == FuId.SORTED_DICTIONARY_CLASS) {
				this.#hasSortedDictionaryInsert = true;
				this.writePostfix(obj, ".replace(");
			}
			else
				this.writePostfix(obj, ".require(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeInsertedArg(obj.type.asClassType().getValueType(), args, 1);
			break;
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.write("tuple(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeStaticInitializer(obj.type.asClassType().getValueType());
			this.write(") in ");
			this.#writeClassReference(obj);
			if (parent > FuPriority.AND)
				this.writeChar(41);
			break;
		case FuId.SORTED_DICTIONARY_REMOVE:
			this.#writeClassReference(obj);
			this.write(".removeKey(tuple(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.#writeStaticInitializer(obj.type.asClassType().getValueType());
			this.write("))");
			break;
		case FuId.TEXT_WRITER_WRITE:
		case FuId.TEXT_WRITER_WRITE_LINE:
			this.writePostfix(obj, ".");
			this.#writeWrite(args, method.id == FuId.TEXT_WRITER_WRITE_LINE);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			this.writePostfix(obj, ".write(");
			if (!(args[0] instanceof FuLiteralChar))
				this.write("cast(char) ");
			args[0].accept(this, FuPriority.PRIMARY);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			this.writePostfix(obj, ".write(cast(dchar) ");
			args[0].accept(this, FuPriority.PRIMARY);
			this.writeChar(41);
			break;
		case FuId.CONSOLE_READ_LINE:
			this.include("std.stdio");
			this.include("std.string");
			this.write("readln.chomp");
			break;
		case FuId.CONSOLE_WRITE:
		case FuId.CONSOLE_WRITE_LINE:
			this.write("stdout.");
			this.#writeWrite(args, method.id == FuId.CONSOLE_WRITE_LINE);
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.include("std.process");
			this.writeCall("environment.get", args[0]);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.include("std.datetime");
			this.write("(Clock.currTime() - SysTime(unixTimeToStdTime(0))).total!\"msecs\"");
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.#bitConverter = true;
			this.write("fuBitCast!(");
			this.writeType(type, false);
			this.write(", ");
			this.writeType(method.firstParameter().type, false);
			this.writeCall(")", args[0]);
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.include("std.base64");
			this.write("Base64.encode(");
			if (this.isWholeArray(args[0], args[1], args[2]))
				args[0].accept(this, FuPriority.ARGUMENT);
			else
				this.#writeSlice(args[0], args[1], args[2]);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.writePostfix(args[0], ".length");
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.include("std.string");
			this.writePostfix(args[0], ".representation");
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.include("std.string");
			this.include("std.algorithm");
			this.writePostfix(args[0], ".representation.copy(");
			this.#writeSlice(args[1], args[2], null);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_STRING:
			this.write("cast(string) ");
			this.#writeSlice(args[0], args[1], args[2]);
			this.write(".idup");
			break;
		case FuId.REGEX_COMPILE:
			this.include("std.regex");
			this.write("regex(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeRegexOptions(args, ", \"", "", "\"", "i", "m", "s");
			this.writeChar(41);
			break;
		case FuId.REGEX_ESCAPE:
			this.include("std.regex");
			this.include("std.conv");
			this.writePostfix(args[0], ".escaper.to!string");
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			this.include("std.regex");
			this.writePostfix(args[0], ".matchFirst(");
			(args.length > 1 ? args[1] : obj).accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.REGEX_IS_MATCH_STR:
			this.include("std.regex");
			this.writePostfix(args[0], ".matchFirst(");
			if (this.getRegexOptions(args) != RegexOptions.NONE)
				this.write("regex(");
			(args.length > 1 ? args[1] : obj).accept(this, FuPriority.ARGUMENT);
			this.writeRegexOptions(args, ", \"", "", "\")", "i", "m", "s");
			this.writeChar(41);
			break;
		case FuId.MATCH_FIND_STR:
			this.include("std.regex");
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			args[0].accept(this, FuPriority.PRIMARY);
			this.write(".matchFirst(");
			if (this.getRegexOptions(args) != RegexOptions.NONE)
				this.write("regex(");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.writeRegexOptions(args, ", \"", "", "\")", "i", "m", "s");
			this.write("))");
			break;
		case FuId.MATCH_FIND_REGEX:
			this.include("std.regex");
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			this.writeMethodCall(args[0], "matchFirst", args[1]);
			this.writeChar(41);
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writeIndexing(obj, args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
			this.writeCall("parseJSON", args[0]);
			break;
		case FuId.JSON_ELEMENT_IS_OBJECT:
			this.#writeJsonElementIs(obj, "object", parent);
			break;
		case FuId.JSON_ELEMENT_IS_ARRAY:
			this.#writeJsonElementIs(obj, "array", parent);
			break;
		case FuId.JSON_ELEMENT_IS_STRING:
			this.#writeJsonElementIs(obj, "string", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NUMBER:
			this.#writeJsonElementIs(obj, "float_", parent);
			break;
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
			if (parent > FuPriority.COND_OR)
				this.writeChar(40);
			this.writePostfix(obj, ".type == JSONType.true_ || ");
			this.writePostfix(obj, ".type == JSONType.false_");
			if (parent > FuPriority.COND_OR)
				this.writeChar(41);
			break;
		case FuId.JSON_ELEMENT_IS_NULL:
			this.#writeJsonElementIs(obj, "null_", parent);
			break;
		case FuId.JSON_ELEMENT_GET_OBJECT:
			this.writePostfix(obj, ".object");
			break;
		case FuId.JSON_ELEMENT_GET_ARRAY:
			this.writePostfix(obj, ".array");
			break;
		case FuId.JSON_ELEMENT_GET_STRING:
			this.writePostfix(obj, ".str");
			break;
		case FuId.JSON_ELEMENT_GET_DOUBLE:
			this.writePostfix(obj, ".get!double");
			break;
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			this.writePostfix(obj, ".boolean");
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_LOG2:
		case FuId.MATH_SQRT:
			this.include("std.math");
			this.writeMathFloating(type, method, args);
			break;
		case FuId.MATH_ABS:
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_INFINITY:
		case FuId.MATH_IS_NA_N:
		case FuId.MATH_ROUND:
			this.include("std.math");
			this.writeCamelCase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_CEILING:
			this.include("std.math");
			this.writeCall("ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			this.include("std.algorithm");
			this.writeLowercase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.include("std.math");
			this.writeCall("fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_TRUNCATE:
			this.include("std.math");
			this.writeCall("trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeIndexingExpr(expr, parent)
	{
		this.#writeClassReference(expr.left);
		let klass = expr.left.type;
		switch (klass.class.id) {
		case FuId.ARRAY_PTR_CLASS:
		case FuId.ARRAY_STORAGE_CLASS:
		case FuId.LIST_CLASS:
		case FuId.DICTIONARY_CLASS:
			this.writeChar(91);
			expr.right.accept(this, FuPriority.ARGUMENT);
			this.writeChar(93);
			break;
		case FuId.SORTED_DICTIONARY_CLASS:
			console.assert(parent != FuPriority.ASSIGN);
			this.#hasSortedDictionaryFind = true;
			this.include("std.container.rbtree");
			this.include("std.typecons");
			this.write(".find(");
			this.writeStronglyCoerced(klass.getKeyType(), expr.right);
			this.writeChar(41);
			break;
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.notSupported(expr, "OrderedDictionary");
			break;
		default:
			throw new Error();
		}
	}

	static #isIsComparable(expr)
	{
		let klass;
		return expr instanceof FuLiteralNull || ((klass = expr.type) instanceof FuClassType && klass.class.id == FuId.ARRAY_PTR_CLASS);
	}

	writeEqual(left, right, parent, not)
	{
		if ((left != null && GenD.#isIsComparable(left)) || GenD.#isIsComparable(right))
			this.writeEqualExpr(left, right, parent, not ? " !is " : " is ");
		else
			super.writeEqual(left, right, parent, not);
	}

	writeAssign(expr, parent)
	{
		let indexing;
		let dict;
		if ((indexing = expr.left) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET && (dict = indexing.left.type) instanceof FuClassType) {
			switch (dict.class.id) {
			case FuId.SORTED_DICTIONARY_CLASS:
				this.#hasSortedDictionaryInsert = true;
				this.writePostfix(indexing.left, ".replace(");
				indexing.right.accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				this.writeNotPromoted(expr.type, expr.right);
				this.writeChar(41);
				return;
			default:
				break;
			}
		}
		super.writeAssign(expr, parent);
	}

	#writeIsVar(switchVar, left, right, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		let symbol;
		let klass;
		if ((symbol = right) instanceof FuSymbolReference && (klass = symbol.symbol) instanceof FuClass) {
			this.write("cast(");
			this.write(klass.name);
			this.write(") ");
			this.writeExprOrSwitchValue(switchVar, left, FuPriority.PRIMARY);
		}
		else if (right instanceof FuVar) {
			const def = right;
			this.writeChar(40);
			this.writeName(def);
			this.write(" = cast(");
			this.write(def.type.name);
			this.write(") ");
			this.writeExprOrSwitchValue(switchVar, left, FuPriority.PRIMARY);
			this.writeChar(41);
		}
		else
			throw new Error();
		this.write(" !is null");
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.IS:
			this.#writeIsVar(false, expr.left, expr.right, parent >= FuPriority.OR && parent <= FuPriority.MUL ? FuPriority.PRIMARY : parent);
			return;
		case FuToken.PLUS:
			if (expr.type.id == FuId.STRING_STORAGE_TYPE) {
				expr.left.accept(this, FuPriority.ASSIGN);
				this.write(" ~ ");
				expr.right.accept(this, FuPriority.ASSIGN);
				return;
			}
			break;
		case FuToken.ADD_ASSIGN:
			if (expr.left.type.id == FuId.STRING_STORAGE_TYPE) {
				expr.left.accept(this, FuPriority.ASSIGN);
				this.write(" ~= ");
				this.writeAssignRight(expr);
				return;
			}
			break;
		default:
			break;
		}
		super.visitBinaryExpr(expr, parent);
	}

	visitLambdaExpr(expr)
	{
		this.writeName(expr.first);
		this.write(" => ");
		expr.body.accept(this, FuPriority.STATEMENT);
	}

	visitExpr(statement)
	{
		if (!this.tryWriteTryParse(statement, null, null))
			super.visitExpr(statement);
	}

	writeAssert(statement)
	{
		this.write("assert(");
		statement.cond.accept(this, FuPriority.ARGUMENT);
		if (statement.message != null) {
			this.write(", ");
			statement.message.accept(this, FuPriority.ARGUMENT);
		}
		this.writeLine(");");
	}

	visitForeach(statement)
	{
		this.write("foreach (");
		let dict;
		if ((dict = statement.collection.type) instanceof FuClassType && dict.class.typeParameterCount == 2) {
			this.writeTypeAndName(statement.getVar());
			this.write(", ");
			this.writeTypeAndName(statement.getValueVar());
		}
		else
			this.writeTypeAndName(statement.getVar());
		this.write("; ");
		this.#writeClassReference(statement.collection);
		let set;
		if ((set = statement.collection.type) instanceof FuClassType && set.class.id == FuId.HASH_SET_CLASS)
			this.write(".byKey");
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	visitIf(statement)
	{
		if (!this.tryWriteIfTryParse(statement))
			super.visitIf(statement);
	}

	visitLock(statement)
	{
		this.writeCall("synchronized ", statement.lock);
		this.writeChild(statement.body);
	}

	writeSwitchCaseTypeVar(value)
	{
		this.defineVar(value);
	}

	writeSwitchCaseCond(switchVar, switchValue, value, parent)
	{
		let symbol;
		if ((symbol = value) instanceof FuSymbolReference && symbol.symbol instanceof FuClass)
			this.#writeIsVar(switchVar, switchValue, value, parent);
		else if (value instanceof FuVar)
			this.#writeIsVar(switchVar, switchValue, value, parent);
		else
			super.writeSwitchCaseCond(switchVar, switchValue, value, parent);
	}

	visitSwitch(statement)
	{
		this.writeTemporaries(statement.value);
		if (statement.isTypeMatching() || statement.hasWhen())
			this.writeSwitchAsIfsWithGoto(statement);
		else {
			this.startSwitch(statement);
			this.writeLine("default:");
			this.indent++;
			if (statement.defaultBody.length > 0)
				this.writeSwitchCaseBody(statement.defaultBody);
			else
				this.writeLine("assert(false);");
			this.indent--;
			this.writeCharLine(125);
		}
	}

	writeThrowMessage(expr)
	{
		if (expr == null)
			this.write("\"\"");
		else
			expr.accept(this, FuPriority.ARGUMENT);
	}

	writeEnum(enu)
	{
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		this.writePublic(enu);
		this.write("enum ");
		this.write(enu.name);
		this.openBlock();
		enu.acceptValues(this);
		this.writeNewLine();
		this.closeBlock();
	}

	writeConst(konst)
	{
		this.writeDoc(konst.documentation);
		this.write("static immutable ");
		this.writeTypeAndName(konst);
		this.write(" = ");
		this.writeCoercedExpr(konst.type, konst.value);
		this.writeCharLine(59);
	}

	writeField(field)
	{
		this.writeNewLine();
		this.writeDoc(field.documentation);
		this.#writeVisibility(field.visibility);
		this.writeTypeAndName(field);
		if (field.value instanceof FuLiteral) {
			this.write(" = ");
			this.writeCoercedExpr(field.type, field.value);
		}
		this.writeCharLine(59);
	}

	isShortMethod(method)
	{
		let ret;
		return (ret = method.body) instanceof FuReturn && !GenD.hasTemporaries(ret.value);
	}

	writeMethod(method)
	{
		if (method.id == FuId.CLASS_TO_STRING && method.callType == FuCallType.ABSTRACT)
			return;
		this.writeNewLine();
		this.writeDoc(method.documentation);
		this.writeParametersAndThrowsDoc(method);
		this.#writeVisibility(method.visibility);
		if (method.id == FuId.CLASS_TO_STRING)
			this.write("override ");
		else if (method.isPure())
			this.write("static pure ");
		else
			this.#writeCallType(method.callType, "final override ");
		this.writeTypeAndName(method);
		this.writeParameters(method, true);
		this.writeBody(method);
	}

	writeClass(klass, program)
	{
		this.writeNewLine();
		this.writeDoc(klass.documentation);
		if (klass.callType == FuCallType.SEALED)
			this.write("final ");
		this.openClass(klass, "", " : ");
		if (this.needsConstructor(klass)) {
			if (klass.constructor_ != null) {
				this.writeDoc(klass.constructor_.documentation);
				this.#writeVisibility(klass.constructor_.visibility);
			}
			else
				this.write("private ");
			this.writeLine("this()");
			this.openBlock();
			this.writeConstructorBody(klass);
			this.closeBlock();
		}
		else if (klass.id == FuId.EXCEPTION_CLASS) {
			this.include("std.exception");
			this.writeLine("mixin basicExceptionCtors;");
		}
		this.writeMembers(klass, false);
		this.closeBlock();
	}

	writeCoercedInternal(type, expr, parent)
	{
		if (type instanceof FuRangeType)
			this.writeStaticCast(type, expr);
		else if (type instanceof FuFloatingType && !(expr.type instanceof FuFloatingType))
			this.writeStaticCast(type, expr);
		else if (type instanceof FuClassType && !(type instanceof FuArrayStorageType) && expr.type instanceof FuArrayStorageType) {
			super.writeCoercedInternal(type, expr, FuPriority.PRIMARY);
			this.write("[]");
		}
		else
			super.writeCoercedInternal(type, expr, parent);
	}

	#writeResources(resources)
	{
		this.writeNewLine();
		this.writeLine("private static struct FuResource");
		this.openBlock();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			this.write("private static immutable ubyte[] ");
			this.writeResourceName(name);
			this.writeLine(" = [");
			this.writeChar(9);
			this.writeBytes(content);
			this.writeLine(" ];");
		}
		this.closeBlock();
	}

	#writeMain(main, namespace)
	{
		this.writeNewLine();
		this.writeType(main.type, true);
		if (main.parameters.count() == 1) {
			this.write(" main(string[] args) => ");
			this.writeName(main.parent);
			this.writeLine(".main(args[1 .. $]);");
		}
		else {
			this.write(" main() => ");
			if (namespace.length != 0) {
				this.write(namespace);
				this.writeChar(46);
			}
			this.writeName(main.parent);
			this.writeLine(".main();");
		}
	}

	writeProgram(program, outputFile, namespace)
	{
		this.#hasListInsert = false;
		this.#hasListRemoveAt = false;
		this.#hasQueueDequeue = false;
		this.#hasStackPop = false;
		this.#hasSortedDictionaryInsert = false;
		this.#hasSortedDictionaryFind = false;
		this.#bitConverter = false;
		this.openStringWriter();
		if (namespace.length != 0) {
			this.write("struct ");
			this.writeLine(namespace);
			this.openBlock();
			this.writeLine("static:");
		}
		this.writeTopLevelNatives(program);
		this.writeTypes(program);
		if (Object.keys(program.resources).length > 0)
			this.#writeResources(program.resources);
		if (namespace.length != 0)
			this.closeBlock();
		this.createFile(null, outputFile);
		if (this.#hasListInsert || this.#hasListRemoveAt || this.#hasStackPop)
			this.include("std.container.array");
		if (this.#hasSortedDictionaryInsert) {
			this.include("std.container.rbtree");
			this.include("std.typecons");
		}
		this.writeIncludes("import ", ";");
		if (this.#hasListInsert) {
			this.writeNewLine();
			this.writeLine("private void insertInPlace(T, U...)(Array!T* arr, size_t pos, auto ref U stuff)");
			this.openBlock();
			this.writeLine("arr.insertAfter((*arr)[0 .. pos], stuff);");
			this.closeBlock();
		}
		if (this.#hasListRemoveAt) {
			this.writeNewLine();
			this.writeLine("private void removeAt(T)(Array!T* arr, size_t pos, size_t count = 1)");
			this.openBlock();
			this.writeLine("arr.linearRemove((*arr)[pos .. pos + count]);");
			this.closeBlock();
		}
		if (this.#hasQueueDequeue) {
			this.writeNewLine();
			this.writeLine("private T dequeue(T)(ref DList!T q)");
			this.openBlock();
			this.writeLine("scope(exit) q.removeFront(); return q.front;");
			this.closeBlock();
		}
		if (this.#hasStackPop) {
			this.writeNewLine();
			this.writeLine("private T pop(T)(ref Array!T stack)");
			this.openBlock();
			this.writeLine("scope(exit) stack.removeBack(); return stack.back;");
			this.closeBlock();
		}
		if (this.#hasSortedDictionaryFind) {
			this.writeNewLine();
			this.writeLine("private U find(T, U)(RedBlackTree!(Tuple!(T, U), \"a[0] < b[0]\") dict, T key)");
			this.openBlock();
			this.writeLine("return dict.equalRange(tuple(key, U.init)).front[1];");
			this.closeBlock();
		}
		if (this.#hasSortedDictionaryInsert) {
			this.writeNewLine();
			this.writeLine("private void replace(T, U)(RedBlackTree!(Tuple!(T, U), \"a[0] < b[0]\") dict, T key, lazy U value)");
			this.openBlock();
			this.writeLine("dict.removeKey(tuple(key, U.init));");
			this.writeLine("dict.insert(tuple(key, value));");
			this.closeBlock();
		}
		if (this.#bitConverter) {
			this.writeNewLine();
			this.writeLine("private T fuBitCast(T, S)(S value)");
			this.openBlock();
			this.writeLine("union U { S s; T t; };");
			this.writeLine("U u = U(value);");
			this.writeLine("return u.t;");
			this.closeBlock();
		}
		this.closeStringWriter();
		if (program.main != null)
			this.#writeMain(program.main, namespace);
		this.closeFile();
	}
}

export class GenJava extends GenTyped
{
	#outputFile;
	#namespace;
	#hasPriorityQueue;
	#hasJsonElement;

	getTargetName()
	{
		return "Java";
	}

	visitLiteralLong(value, parent)
	{
		super.visitLiteralLong(value, parent);
		if (value < -2147483648 || value > 2147483647)
			this.writeChar(76);
	}

	visitLiteralHex(value)
	{
		super.visitLiteralHex(value);
		if (value < -2147483648 || value > 2147483647)
			this.writeChar(76);
	}

	getLiteralChars()
	{
		return 0x10000;
	}

	#writeToString(expr, parent)
	{
		switch (expr.type.id) {
		case FuId.LONG_TYPE:
			this.write("Long");
			break;
		case FuId.FLOAT_TYPE:
			this.write("Float");
			break;
		case FuId.DOUBLE_TYPE:
		case FuId.FLOAT_INT_TYPE:
			this.write("Double");
			break;
		case FuId.STRING_PTR_TYPE:
		case FuId.STRING_STORAGE_TYPE:
			expr.accept(this, parent);
			return;
		default:
			if (expr.type instanceof FuIntegerType)
				this.write("Integer");
			else if (expr.type instanceof FuClassType) {
				this.writePostfix(expr, ".toString()");
				return;
			}
			else
				throw new Error();
			break;
		}
		this.writeCall(".toString", expr);
	}

	writePrintfWidth(part)
	{
		if (part.precision >= 0 && part.argument.type instanceof FuIntegerType) {
			this.writeChar(48);
			this.visitLiteralLong(BigInt(part.precision), FuPriority.PRIMARY);
		}
		else
			super.writePrintfWidth(part);
	}

	visitInterpolatedString(expr, parent)
	{
		if (expr.isToString(32))
			this.#writeToString(expr.parts[0].argument, parent);
		else {
			this.write("String.format(");
			this.writePrintf(expr, false);
		}
	}

	#writeCamelCaseNotKeyword(name)
	{
		this.writeCamelCase(name);
		switch (name) {
		case "Abstract":
		case "Assert":
		case "Boolean":
		case "Break":
		case "Byte":
		case "Case":
		case "Catch":
		case "Char":
		case "Class":
		case "Const":
		case "Continue":
		case "Default":
		case "Do":
		case "Double":
		case "Else":
		case "Enum":
		case "Extends":
		case "False":
		case "Final":
		case "Finally":
		case "Float":
		case "For":
		case "Foreach":
		case "Goto":
		case "If":
		case "Implements":
		case "Import":
		case "Instanceof":
		case "Int":
		case "Interface":
		case "Long":
		case "Native":
		case "New":
		case "Null":
		case "Package":
		case "Private":
		case "Protected":
		case "Public":
		case "Return":
		case "Short":
		case "Static":
		case "Strictfp":
		case "String":
		case "Super":
		case "Switch":
		case "Synchronized":
		case "Transient":
		case "Throw":
		case "Throws":
		case "True":
		case "Try":
		case "Void":
		case "Volatile":
		case "While":
		case "Yield":
		case "boolean":
		case "catch":
		case "char":
		case "extends":
		case "final":
		case "finally":
		case "goto":
		case "implements":
		case "import":
		case "instanceof":
		case "interface":
		case "package":
		case "private":
		case "strictfp":
		case "super":
		case "synchronized":
		case "transient":
		case "try":
		case "volatile":
		case "yield":
			this.writeChar(95);
			break;
		default:
			break;
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType)
			this.write(symbol.name);
		else if (symbol instanceof FuConst) {
			const konst = symbol;
			this.writeUppercaseConstName(konst);
		}
		else if (symbol instanceof FuVar) {
			let forEach;
			if ((forEach = symbol.parent) instanceof FuForeach && forEach.count() == 2) {
				let element = forEach.getVar();
				this.#writeCamelCaseNotKeyword(element.name);
				this.write(symbol == element ? ".getKey()" : ".getValue()");
			}
			else
				this.#writeCamelCaseNotKeyword(symbol.name);
		}
		else if (symbol instanceof FuMember)
			this.#writeCamelCaseNotKeyword(symbol.name);
		else
			throw new Error();
	}

	#writeVisibility(visibility)
	{
		switch (visibility) {
		case FuVisibility.PRIVATE:
			this.write("private ");
			break;
		case FuVisibility.INTERNAL:
			break;
		case FuVisibility.PROTECTED:
			this.write("protected ");
			break;
		case FuVisibility.PUBLIC:
			this.write("public ");
			break;
		default:
			throw new Error();
		}
	}

	getTypeId(type, promote)
	{
		let id = super.getTypeId(type, promote);
		switch (id) {
		case FuId.BYTE_RANGE:
			return FuId.S_BYTE_RANGE;
		case FuId.U_SHORT_RANGE:
			return FuId.INT_TYPE;
		default:
			return id;
		}
	}

	static #isJavaEnum(enu)
	{
		for (let symbol = enu.first; symbol != null; symbol = symbol.next) {
			let konst;
			if ((konst = symbol) instanceof FuConst && !(konst.value instanceof FuImplicitEnumValue))
				return false;
		}
		return true;
	}

	#writeCollectionType(name, elementType)
	{
		this.include("java.util." + name);
		this.write(name);
		this.writeChar(60);
		this.#writeJavaType(elementType, false, true);
		this.writeChar(62);
	}

	#writeDictType(name, dict)
	{
		this.write(name);
		this.writeChar(60);
		this.#writeJavaType(dict.getKeyType(), false, true);
		this.write(", ");
		this.#writeJavaType(dict.getValueType(), false, true);
		this.writeChar(62);
	}

	#writeJavaType(type, promote, needClass)
	{
		if (type instanceof FuNumericType) {
			switch (this.getTypeId(type, promote)) {
			case FuId.S_BYTE_RANGE:
				this.write(needClass ? "Byte" : "byte");
				break;
			case FuId.SHORT_RANGE:
				this.write(needClass ? "Short" : "short");
				break;
			case FuId.INT_TYPE:
			case FuId.N_INT_TYPE:
				this.write(needClass ? "Integer" : "int");
				break;
			case FuId.LONG_TYPE:
				this.write(needClass ? "Long" : "long");
				break;
			case FuId.FLOAT_TYPE:
				this.write(needClass ? "Float" : "float");
				break;
			case FuId.DOUBLE_TYPE:
				this.write(needClass ? "Double" : "double");
				break;
			default:
				throw new Error();
			}
		}
		else if (type instanceof FuEnum) {
			const enu = type;
			this.write(enu.id == FuId.BOOL_TYPE ? needClass ? "Boolean" : "boolean" : GenJava.#isJavaEnum(enu) ? enu.name : needClass ? "Integer" : "int");
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			switch (klass.class.id) {
			case FuId.STRING_CLASS:
				this.write("String");
				break;
			case FuId.ARRAY_PTR_CLASS:
			case FuId.ARRAY_STORAGE_CLASS:
				this.writeType(klass.getElementType(), false);
				this.write("[]");
				break;
			case FuId.LIST_CLASS:
				this.#writeCollectionType("ArrayList", klass.getElementType());
				break;
			case FuId.QUEUE_CLASS:
				this.#writeCollectionType("ArrayDeque", klass.getElementType());
				break;
			case FuId.STACK_CLASS:
				this.#writeCollectionType("Stack", klass.getElementType());
				break;
			case FuId.PRIORITY_QUEUE_CLASS:
				this.#hasPriorityQueue = true;
				this.include("java.util.PriorityQueue");
				this.write("PriorityQueue<FuPriorityQueueEntry<");
				this.#writeJavaType(klass.typeArg0, false, true);
				this.write(", ");
				this.#writeJavaType(klass.typeArg1, false, true);
				this.write(">>");
				break;
			case FuId.HASH_SET_CLASS:
				this.#writeCollectionType("HashSet", klass.getElementType());
				break;
			case FuId.SORTED_SET_CLASS:
				this.#writeCollectionType("TreeSet", klass.getElementType());
				break;
			case FuId.DICTIONARY_CLASS:
				this.include("java.util.HashMap");
				this.#writeDictType("HashMap", klass);
				break;
			case FuId.SORTED_DICTIONARY_CLASS:
				this.include("java.util.TreeMap");
				this.#writeDictType("TreeMap", klass);
				break;
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.include("java.util.LinkedHashMap");
				this.#writeDictType("LinkedHashMap", klass);
				break;
			case FuId.TEXT_WRITER_CLASS:
				this.write("Appendable");
				break;
			case FuId.STRING_WRITER_CLASS:
				this.include("java.io.StringWriter");
				this.write("StringWriter");
				break;
			case FuId.REGEX_CLASS:
				this.include("java.util.regex.Pattern");
				this.write("Pattern");
				break;
			case FuId.MATCH_CLASS:
				this.include("java.util.regex.Matcher");
				this.write("Matcher");
				break;
			case FuId.LOCK_CLASS:
				this.write("Object");
				break;
			default:
				this.write(klass.class.name);
				break;
			}
		}
		else
			this.write(type.name);
	}

	writeType(type, promote)
	{
		this.#writeJavaType(type, promote, false);
	}

	writeNew(klass, parent)
	{
		this.write("new ");
		this.writeType(klass, false);
		this.write("()");
	}

	writeResource(name, length)
	{
		this.write("FuResource.getByteArray(");
		this.visitLiteralString(name);
		this.write(", ");
		this.visitLiteralLong(BigInt(length), FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	static #isUnsignedByte(type)
	{
		let range;
		return type.id == FuId.BYTE_RANGE && (range = type) instanceof FuRangeType && range.max > 127;
	}

	static #isUnsignedByteIndexing(expr)
	{
		return expr.isIndexing() && GenJava.#isUnsignedByte(expr.type);
	}

	#writeIndexingInternal(expr)
	{
		if (expr.left.type.isArray())
			super.writeIndexingExpr(expr, FuPriority.AND);
		else
			this.writeMethodCall(expr.left, "get", expr.right);
	}

	visitPrefixExpr(expr, parent)
	{
		if ((expr.op == FuToken.INCREMENT || expr.op == FuToken.DECREMENT) && GenJava.#isUnsignedByteIndexing(expr.inner)) {
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.write(expr.op == FuToken.INCREMENT ? "++" : "--");
			let indexing = expr.inner;
			this.#writeIndexingInternal(indexing);
			if (parent != FuPriority.STATEMENT)
				this.write(" & 0xff");
			if (parent > FuPriority.AND)
				this.writeChar(41);
		}
		else
			super.visitPrefixExpr(expr, parent);
	}

	visitPostfixExpr(expr, parent)
	{
		if ((expr.op == FuToken.INCREMENT || expr.op == FuToken.DECREMENT) && GenJava.#isUnsignedByteIndexing(expr.inner)) {
			if (parent > FuPriority.AND)
				this.writeChar(40);
			let indexing = expr.inner;
			this.#writeIndexingInternal(indexing);
			this.write(expr.op == FuToken.INCREMENT ? "++" : "--");
			if (parent != FuPriority.STATEMENT)
				this.write(" & 0xff");
			if (parent > FuPriority.AND)
				this.writeChar(41);
		}
		else
			super.visitPostfixExpr(expr, parent);
	}

	#writeSByteLiteral(literal)
	{
		if (literal.value >= 0x80)
			this.write("(byte) ");
		literal.accept(this, FuPriority.PRIMARY);
	}

	static #isCollectionIndexing(expr)
	{
		let binary;
		return (binary = expr) instanceof FuBinaryExpr && binary.op == FuToken.LEFT_BRACKET && !binary.left.type.isArray() && !(binary.left.type instanceof FuStringType);
	}

	writeEqual(left, right, parent, not)
	{
		if ((left == null || left.type instanceof FuStringType) && right.type instanceof FuStringType) {
			if (not)
				this.writeChar(33);
			this.writeExprOrSwitchValue(left == null, left, FuPriority.PRIMARY);
			this.writeCall(".equals", right);
		}
		else if (left == null)
			super.writeEqual(left, right, parent, not);
		else {
			let rightLiteral;
			if (GenJava.#isUnsignedByteIndexing(left) && (rightLiteral = right) instanceof FuLiteralLong && rightLiteral.type.id == FuId.BYTE_RANGE) {
				if (parent > FuPriority.EQUALITY)
					this.writeChar(40);
				let indexing = left;
				this.#writeIndexingInternal(indexing);
				this.write(GenJava.getEqOp(not));
				this.#writeSByteLiteral(rightLiteral);
				if (parent > FuPriority.EQUALITY)
					this.writeChar(41);
			}
			else {
				if (left.type instanceof FuNumericType && GenJava.#isCollectionIndexing(left) && GenJava.#isCollectionIndexing(right))
					this.writeStaticCastType(left.type);
				super.writeEqual(left, right, parent, not);
			}
		}
	}

	writeCoercedLiteral(type, expr)
	{
		if (GenJava.#isUnsignedByte(type)) {
			let literal = expr;
			this.#writeSByteLiteral(literal);
		}
		else
			super.writeCoercedLiteral(type, expr);
	}

	writeRel(expr, parent, op)
	{
		let enu;
		if ((enu = expr.left.type) instanceof FuEnum && GenJava.#isJavaEnum(enu)) {
			if (parent > FuPriority.COND_AND)
				this.writeChar(40);
			this.writeMethodCall(expr.left, "compareTo", expr.right);
			this.write(op);
			this.writeChar(48);
			if (parent > FuPriority.COND_AND)
				this.writeChar(41);
		}
		else
			super.writeRel(expr, parent, op);
	}

	writeAnd(expr, parent)
	{
		let rightLiteral;
		if (GenJava.#isUnsignedByteIndexing(expr.left) && (rightLiteral = expr.right) instanceof FuLiteralLong) {
			if (parent > FuPriority.COND_AND && parent != FuPriority.AND)
				this.writeChar(40);
			let indexing = expr.left;
			this.#writeIndexingInternal(indexing);
			this.write(" & ");
			this.visitLiteralLong(0xffn & rightLiteral.value, FuPriority.AND);
			if (parent > FuPriority.COND_AND && parent != FuPriority.AND)
				this.writeChar(41);
		}
		else
			super.writeAnd(expr, parent);
	}

	writeStringLength(expr)
	{
		this.writePostfix(expr, ".length()");
	}

	writeCharAt(expr)
	{
		this.writeMethodCall(expr.left, "charAt", expr.right);
	}

	static #isForeachUnsignedBytes(expr)
	{
		let loop;
		if ((loop = expr.symbol.parent) instanceof FuForeach) {
			let klass = loop.collection.type;
			if (klass.class.id == FuId.STRING_CLASS)
				return false;
			let elementType = expr.symbol == loop.first ? klass.getElementType() : klass.getValueType();
			return GenJava.#isUnsignedByte(elementType);
		}
		return false;
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.write("System.err");
			break;
		case FuId.CONSOLE_OUT:
			this.write("System.out");
			break;
		case FuId.LIST_COUNT:
		case FuId.QUEUE_COUNT:
		case FuId.STACK_COUNT:
		case FuId.PRIORITY_QUEUE_COUNT:
		case FuId.HASH_SET_COUNT:
		case FuId.SORTED_SET_COUNT:
		case FuId.DICTIONARY_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
		case FuId.ORDERED_DICTIONARY_COUNT:
			expr.left.accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(expr.left, expr);
			this.write("size()");
			break;
		case FuId.MATH_NA_N:
			this.write("Float.NaN");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.write("Float.NEGATIVE_INFINITY");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.write("Float.POSITIVE_INFINITY");
			break;
		default:
			if (this.writeJavaMatchProperty(expr, parent))
				break;
			if (GenJava.#isForeachUnsignedBytes(expr)) {
				if (parent > FuPriority.AND)
					this.writeChar(40);
				super.visitSymbolReference(expr, FuPriority.AND);
				this.write(" & 0xff");
				if (parent > FuPriority.AND)
					this.writeChar(41);
			}
			else
				super.visitSymbolReference(expr, parent);
			break;
		}
	}

	#writeArrayBinarySearchFill(obj, method, args)
	{
		this.include("java.util.Arrays");
		this.write("Arrays.");
		this.write(method);
		this.writeChar(40);
		obj.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		if (args.length == 3) {
			this.writeStartEnd(args[1], args[2]);
			this.write(", ");
		}
		this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
		this.writeChar(41);
	}

	#writeMethodCallNoArgs(obj, method)
	{
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(46);
		this.write(method);
		this.write("()");
	}

	#writeCollectionGet(obj, method, parent)
	{
		if (GenJava.#isUnsignedByte(obj.type.asClassType().getElementType())) {
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.#writeMethodCallNoArgs(obj, method);
			this.write(" & 0xff");
			if (parent > FuPriority.AND)
				this.writeChar(41);
		}
		else
			this.#writeMethodCallNoArgs(obj, method);
	}

	#writeWrite(method, args, newLine)
	{
		let interpolated;
		if (args.length == 1 && (interpolated = args[0]) instanceof FuInterpolatedString) {
			this.write(".format(");
			this.writePrintf(interpolated, newLine);
		}
		else {
			this.write(".print");
			if (newLine)
				this.write("ln");
			this.writeCoercedArgsInParentheses(method, args);
		}
	}

	#writeCompileRegex(args, argIndex)
	{
		this.include("java.util.regex.Pattern");
		this.write("Pattern.compile(");
		args[argIndex].accept(this, FuPriority.ARGUMENT);
		this.writeRegexOptions(args, ", ", " | ", "", "Pattern.CASE_INSENSITIVE", "Pattern.MULTILINE", "Pattern.DOTALL");
		this.writeChar(41);
	}

	#writeMathIs(name, arg)
	{
		this.#writeJavaType(arg.type, true, true);
		this.write(".is");
		this.writeCall(name, arg);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.STRING_CONTAINS:
		case FuId.STRING_ENDS_WITH:
		case FuId.STRING_INDEX_OF:
		case FuId.STRING_LAST_INDEX_OF:
		case FuId.STRING_REPLACE:
		case FuId.STRING_STARTS_WITH:
		case FuId.LIST_CLEAR:
		case FuId.LIST_CONTAINS:
		case FuId.LIST_INDEX_OF:
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_CLEAR:
		case FuId.PRIORITY_QUEUE_CLEAR:
		case FuId.HASH_SET_CLEAR:
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_CLEAR:
		case FuId.SORTED_SET_REMOVE:
		case FuId.DICTIONARY_CLEAR:
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_REMOVE:
		case FuId.ORDERED_DICTIONARY_CLEAR:
		case FuId.ORDERED_DICTIONARY_CONTAINS_KEY:
		case FuId.ORDERED_DICTIONARY_REMOVE:
		case FuId.TEXT_WRITER_FLUSH:
		case FuId.STRING_WRITER_TO_STRING:
		case FuId.MATH_ABS:
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			if (obj != null) {
				if (GenJava.isReferenceTo(obj, FuId.BASE_PTR))
					this.write("super");
				else
					obj.accept(this, FuPriority.PRIMARY);
				this.writeChar(46);
			}
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			args[0].accept(this, parent);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			let enu = obj.type;
			if (GenJava.#isJavaEnum(enu))
				this.writePostfix(obj, ".ordinal()");
			else
				obj.accept(this, parent);
			break;
		case FuId.DOUBLE_TRY_PARSE:
			this.include("java.util.function.DoubleSupplier");
			this.write("!Double.isNaN(");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ((DoubleSupplier) () -> { try { return Double.parseDouble(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("); } catch (NumberFormatException e) { return Double.NaN; } }).getAsDouble())");
			break;
		case FuId.STRING_SUBSTRING:
			this.writePostfix(obj, ".substring(");
			args[0].accept(this, FuPriority.ARGUMENT);
			if (args.length == 2) {
				this.write(", ");
				this.writeAdd(args[0], args[1]);
			}
			this.writeChar(41);
			break;
		case FuId.STRING_TO_LOWER:
			this.writePostfix(obj, ".toLowerCase()");
			break;
		case FuId.STRING_TO_UPPER:
			this.writePostfix(obj, ".toUpperCase()");
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
		case FuId.ARRAY_BINARY_SEARCH_PART:
			this.#writeArrayBinarySearchFill(obj, "binarySearch", args);
			break;
		case FuId.ARRAY_COPY_TO:
			this.write("System.arraycopy(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeCoercedArgs(method, args);
			this.writeChar(41);
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			this.#writeArrayBinarySearchFill(obj, "fill", args);
			break;
		case FuId.ARRAY_SORT_ALL:
			this.include("java.util.Arrays");
			this.writeCall("Arrays.sort", obj);
			break;
		case FuId.ARRAY_SORT_PART:
			this.include("java.util.Arrays");
			this.write("Arrays.sort(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeStartEnd(args[0], args[1]);
			this.writeChar(41);
			break;
		case FuId.LIST_ADD:
		case FuId.QUEUE_ENQUEUE:
		case FuId.HASH_SET_ADD:
		case FuId.SORTED_SET_ADD:
			this.writeListAdd(obj, "add", args);
			break;
		case FuId.LIST_ADD_RANGE:
			this.writeMethodCall(obj, "addAll", args[0]);
			break;
		case FuId.LIST_ALL:
			this.writeMethodCall(obj, "stream().allMatch", args[0]);
			break;
		case FuId.LIST_ANY:
			this.writeMethodCall(obj, "stream().anyMatch", args[0]);
			break;
		case FuId.LIST_COPY_TO:
			this.write("for (int _i = 0; _i < ");
			args[3].accept(this, FuPriority.REL);
			this.writeLine("; _i++)");
			this.write("\t");
			args[1].accept(this, FuPriority.PRIMARY);
			this.writeChar(91);
			this.startAdd(args[2]);
			this.write("_i] = ");
			this.writePostfix(obj, ".get(");
			this.startAdd(args[0]);
			this.write("_i)");
			break;
		case FuId.LIST_INSERT:
			this.writeListInsert(obj, "add", args);
			break;
		case FuId.LIST_LAST:
			this.writePostfix(obj, ".get(");
			this.writePostfix(obj, ".size() - 1)");
			break;
		case FuId.LIST_REMOVE_AT:
			this.writeMethodCall(obj, "remove", args[0]);
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.writePostfix(obj, ".subList(");
			this.writeStartEnd(args[0], args[1]);
			this.write(").clear()");
			break;
		case FuId.LIST_SORT_ALL:
			this.writePostfix(obj, ".sort(null)");
			break;
		case FuId.LIST_SORT_PART:
			this.writePostfix(obj, ".subList(");
			this.writeStartEnd(args[0], args[1]);
			this.write(").sort(null)");
			break;
		case FuId.QUEUE_DEQUEUE:
			this.#writeCollectionGet(obj, "remove", parent);
			break;
		case FuId.QUEUE_PEEK:
			this.#writeCollectionGet(obj, "element", parent);
			break;
		case FuId.STACK_PEEK:
			this.#writeCollectionGet(obj, "peek", parent);
			break;
		case FuId.STACK_POP:
			this.#writeCollectionGet(obj, "pop", parent);
			break;
		case FuId.STACK_PUSH:
			this.writeListAdd(obj, "push", args);
			break;
		case FuId.PRIORITY_QUEUE_DEQUEUE:
			this.#writeCollectionGet(obj, "remove().get", parent);
			break;
		case FuId.PRIORITY_QUEUE_ENQUEUE:
			this.writePostfix(obj, ".add(new FuPriorityQueueEntry(");
			this.writeNotPromoted(obj.type.asClassType().getElementType(), args[0]);
			this.write(", ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write("))");
			break;
		case FuId.PRIORITY_QUEUE_PEEK:
			this.#writeCollectionGet(obj, "element().get", parent);
			break;
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
			this.writeListAdd(obj, "contains", args);
			break;
		case FuId.DICTIONARY_ADD:
			this.writePostfix(obj, ".put(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeNewStorage(obj.type.asClassType().getValueType());
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE:
			if (GenJava.isConsoleStream(obj)) {
				obj.accept(this, FuPriority.PRIMARY);
				this.#writeWrite(method, args, false);
			}
			else if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS) {
				this.writePostfix(obj, ".append(");
				this.#writeToString(args[0], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				this.write("try { ");
				this.writePostfix(obj, ".append(");
				this.#writeToString(args[0], FuPriority.ARGUMENT);
				this.include("java.io.IOException");
				this.write("); } catch (IOException e) { throw new RuntimeException(e); }");
			}
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			if (GenJava.isConsoleStream(obj))
				this.writeCharMethodCall(obj, "print", args[0]);
			else if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS)
				this.writeCharMethodCall(obj, "append", args[0]);
			else {
				this.write("try { ");
				this.writeCharMethodCall(obj, "append", args[0]);
				this.include("java.io.IOException");
				this.write("; } catch (IOException e) { throw new RuntimeException(e); }");
			}
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			if (GenJava.isConsoleStream(obj)) {
				this.writeMethodCall(obj, "print(Character.toChars", args[0]);
				this.writeChar(41);
			}
			else if (obj.type.asClassType().class.id == FuId.STRING_WRITER_CLASS) {
				this.writeMethodCall(obj, "append(Character.toString", args[0]);
				this.writeChar(41);
			}
			else {
				this.write("try { ");
				this.writeMethodCall(obj, "append(Character.toString", args[0]);
				this.include("java.io.IOException");
				this.write("); } catch (IOException e) { throw new RuntimeException(e); }");
			}
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			if (GenJava.isConsoleStream(obj)) {
				obj.accept(this, FuPriority.PRIMARY);
				this.#writeWrite(method, args, true);
			}
			else {
				this.write("try { ");
				this.writePostfix(obj, ".append(");
				if (args.length == 0)
					this.write("'\\n'");
				else {
					let interpolated;
					if ((interpolated = args[0]) instanceof FuInterpolatedString) {
						this.write("String.format(");
						this.writePrintf(interpolated, true);
					}
					else {
						this.#writeToString(args[0], FuPriority.ARGUMENT);
						this.write(").append('\\n'");
					}
				}
				this.include("java.io.IOException");
				this.write("); } catch (IOException e) { throw new RuntimeException(e); }");
			}
			break;
		case FuId.STRING_WRITER_CLEAR:
			this.writePostfix(obj, ".getBuffer().setLength(0)");
			break;
		case FuId.CONSOLE_READ_LINE:
			this.include("java.util.Scanner");
			this.write("new Scanner(System.in).nextLine()");
			break;
		case FuId.CONSOLE_WRITE:
			this.write("System.out");
			this.#writeWrite(method, args, false);
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.write("System.out");
			this.#writeWrite(method, args, true);
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
			this.writeCall("Float.intBitsToFloat", args[0]);
			break;
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
			this.writeCall("Double.longBitsToDouble", args[0]);
			break;
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
			this.writeCall("Float.floatToIntBits", args[0]);
			break;
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.writeCall("Double.doubleToLongBits", args[0]);
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.include("java.util.Base64");
			if (this.isWholeArray(args[0], args[1], args[2]))
				this.writeCall("Base64.getEncoder().encodeToString", args[0]);
			else {
				this.include("java.nio.ByteBuffer");
				this.writeCall("new String(Base64.getEncoder().encode(ByteBuffer.wrap", args[0], args[1], args[2]);
				this.write(").array())");
			}
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.include("java.nio.charset.StandardCharsets");
			this.writePostfix(args[0], ".getBytes(StandardCharsets.UTF_8).length");
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.include("java.nio.charset.StandardCharsets");
			this.writePostfix(args[0], ".getBytes(StandardCharsets.UTF_8)");
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.include("java.nio.ByteBuffer");
			this.include("java.nio.CharBuffer");
			this.include("java.nio.charset.StandardCharsets");
			this.write("StandardCharsets.UTF_8.newEncoder().encode(CharBuffer.wrap(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("), ByteBuffer.wrap(");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writePostfix(args[1], ".length");
			if (!args[2].isLiteralZero()) {
				this.write(" - ");
				args[2].accept(this, FuPriority.MUL);
			}
			this.write("), true)");
			break;
		case FuId.U_T_F8_GET_STRING:
			this.include("java.nio.charset.StandardCharsets");
			this.write("new String(");
			this.writeCoercedArgs(method, args);
			this.write(", StandardCharsets.UTF_8)");
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.writeCall("System.getenv", args[0]);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.write("System.currentTimeMillis()");
			break;
		case FuId.REGEX_COMPILE:
			this.#writeCompileRegex(args, 0);
			break;
		case FuId.REGEX_ESCAPE:
			this.include("java.util.regex.Pattern");
			this.writeCall("Pattern.quote", args[0]);
			break;
		case FuId.REGEX_IS_MATCH_STR:
			this.#writeCompileRegex(args, 1);
			this.writeCall(".matcher", args[0]);
			this.write(".find()");
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			this.writeMethodCall(obj, "matcher", args[0]);
			this.write(".find()");
			break;
		case FuId.MATCH_FIND_STR:
		case FuId.MATCH_FIND_REGEX:
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			if (method.id == FuId.MATCH_FIND_STR)
				this.#writeCompileRegex(args, 1);
			else
				args[1].accept(this, FuPriority.PRIMARY);
			this.writeCall(".matcher", args[0]);
			this.write(").find()");
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writeMethodCall(obj, "group", args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
		case FuId.JSON_ELEMENT_IS_OBJECT:
		case FuId.JSON_ELEMENT_IS_ARRAY:
		case FuId.JSON_ELEMENT_IS_STRING:
		case FuId.JSON_ELEMENT_IS_NUMBER:
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
		case FuId.JSON_ELEMENT_IS_NULL:
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			this.#hasJsonElement = true;
			obj.accept(this, FuPriority.PRIMARY);
			this.writeChar(46);
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_SQRT:
			if (type.id == FuId.FLOAT_TYPE)
				this.write("(float) ");
			this.write("Math.");
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.MATH_CEILING:
			this.writeCall("Math.ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
			this.write("Math.min(Math.max(");
			this.writeClampAsMinMax(args);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.writeCall("Math.fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_IS_FINITE:
			this.#writeMathIs("Finite", args[0]);
			break;
		case FuId.MATH_IS_INFINITY:
			this.#writeMathIs("Infinite", args[0]);
			break;
		case FuId.MATH_IS_NA_N:
			this.#writeMathIs("NaN", args[0]);
			break;
		case FuId.MATH_LOG2:
			if (type.id == FuId.FLOAT_TYPE) {
				this.write("(float) ");
				parent = FuPriority.PRIMARY;
			}
			if (parent > FuPriority.MUL)
				this.writeChar(40);
			this.writeCall("Math.log", args[0]);
			this.write(" * 1.4426950408889635");
			if (parent > FuPriority.MUL)
				this.writeChar(41);
			break;
		case FuId.MATH_ROUND:
			this.writeCall("Math.rint", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeIndexingExpr(expr, parent)
	{
		if (parent != FuPriority.ASSIGN && GenJava.#isUnsignedByte(expr.type)) {
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.#writeIndexingInternal(expr);
			this.write(" & 0xff");
			if (parent > FuPriority.AND)
				this.writeChar(41);
		}
		else
			this.#writeIndexingInternal(expr);
	}

	isPromoted(expr)
	{
		return super.isPromoted(expr) || GenJava.#isUnsignedByteIndexing(expr);
	}

	writeAssignRight(expr)
	{
		let rightBinary;
		if (!GenJava.#isUnsignedByteIndexing(expr.left) && (rightBinary = expr.right) instanceof FuBinaryExpr && rightBinary.hasSideEffect() && GenJava.#isUnsignedByte(expr.right.type)) {
			this.writeChar(40);
			super.writeAssignRight(expr);
			this.write(") & 0xff");
		}
		else
			super.writeAssignRight(expr);
	}

	writeAssign(expr, parent)
	{
		let indexing;
		let klass;
		if ((indexing = expr.left) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET && (klass = indexing.left.type) instanceof FuClassType && !klass.isArray()) {
			this.writePostfix(indexing.left, klass.class.id == FuId.LIST_CLASS ? ".set(" : ".put(");
			indexing.right.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeNotPromoted(expr.type, expr.right);
			this.writeChar(41);
		}
		else
			super.writeAssign(expr, parent);
	}

	getIsOperator()
	{
		return " instanceof ";
	}

	writeVar(def)
	{
		if (def.type.isFinal() && !def.isAssignableStorage())
			this.write("final ");
		super.writeVar(def);
	}

	hasInitCode(def)
	{
		return (def.type instanceof FuArrayStorageType && def.type.getStorageType() instanceof FuStorageType) || super.hasInitCode(def);
	}

	writeInitCode(def)
	{
		if (!this.hasInitCode(def))
			return;
		let array;
		if ((array = def.type) instanceof FuArrayStorageType) {
			let nesting = 0;
			let innerArray;
			while ((innerArray = array.getElementType()) instanceof FuArrayStorageType) {
				this.openLoop("int", nesting++, array.length);
				array = innerArray;
			}
			this.openLoop("int", nesting++, array.length);
			this.writeArrayElement(def, nesting);
			this.write(" = ");
			let storage = array.getElementType();
			this.writeNew(storage, FuPriority.ARGUMENT);
			this.writeCharLine(59);
			while (--nesting >= 0)
				this.closeBlock();
		}
		else
			super.writeInitCode(def);
	}

	visitLambdaExpr(expr)
	{
		this.writeName(expr.first);
		this.write(" -> ");
		expr.body.accept(this, FuPriority.STATEMENT);
	}

	writeTryParseStatement(call, onParsed, onFailure)
	{
		this.write("try ");
		this.openBlock();
		call.method.left.accept(this, FuPriority.ASSIGN);
		this.write(" = ");
		switch (call.method.symbol.id) {
		case FuId.INT_TRY_PARSE:
		case FuId.N_INT_TRY_PARSE:
			this.write("Integer.parseInt");
			break;
		case FuId.LONG_TRY_PARSE:
			this.write("Long.parseLong");
			break;
		case FuId.FLOAT_TRY_PARSE:
			this.write("Float.parseFloat");
			break;
		case FuId.DOUBLE_TRY_PARSE:
			this.write("Double.parseDouble");
			break;
		default:
			throw new Error();
		}
		this.writeInParentheses(call.arguments_);
		this.endStatement();
		this.endTryParse(call, onParsed, "catch (NumberFormatException e_) ", onFailure);
	}

	visitExpr(statement)
	{
		if (!this.tryWriteTryParse(statement, null, null))
			super.visitExpr(statement);
	}

	defineIsVar(binary)
	{
	}

	writeAssert(statement)
	{
		if (statement.completesNormally()) {
			this.write("assert ");
			statement.cond.accept(this, FuPriority.ARGUMENT);
			if (statement.message != null) {
				this.write(" : ");
				statement.message.accept(this, FuPriority.ARGUMENT);
			}
		}
		else {
			this.write("throw new AssertionError(");
			if (statement.message != null)
				statement.message.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
		this.writeCharLine(59);
	}

	startBreakGoto()
	{
		this.write("break fuswitch");
	}

	visitForeach(statement)
	{
		this.write("for (");
		let klass = statement.collection.type;
		switch (klass.class.id) {
		case FuId.STRING_CLASS:
			this.write("int _i = 0; _i < ");
			this.writeStringLength(statement.collection);
			this.write("; _i++) ");
			this.openBlock();
			this.writeTypeAndName(statement.getVar());
			this.write(" = ");
			statement.collection.accept(this, FuPriority.PRIMARY);
			this.writeLine(".charAt(_i);");
			this.flattenBlock(statement.body);
			this.closeBlock();
			return;
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.include("java.util.Map");
			this.#writeDictType("Map.Entry", klass);
			this.writeChar(32);
			this.write(statement.getVar().name);
			this.write(" : ");
			this.writePostfix(statement.collection, ".entrySet()");
			break;
		default:
			this.writeTypeAndName(statement.getVar());
			this.write(" : ");
			statement.collection.accept(this, FuPriority.ARGUMENT);
			break;
		}
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	visitIf(statement)
	{
		if (!this.tryWriteIfTryParse(statement))
			super.visitIf(statement);
	}

	visitLock(statement)
	{
		this.writeCall("synchronized ", statement.lock);
		this.writeChild(statement.body);
	}

	visitReturn(statement)
	{
		if (statement.value != null && this.currentMethod.id == FuId.MAIN) {
			if (!statement.value.isLiteralZero()) {
				this.ensureChildBlock();
				this.write("System.exit(");
				statement.value.accept(this, FuPriority.ARGUMENT);
				this.writeLine(");");
			}
			this.writeLine("return;");
		}
		else
			super.visitReturn(statement);
	}

	writeSwitchValue(expr)
	{
		if (GenJava.#isUnsignedByteIndexing(expr)) {
			let indexing = expr;
			this.#writeIndexingInternal(indexing);
		}
		else
			super.writeSwitchValue(expr);
	}

	writeSwitchCaseValue(statement, value)
	{
		let symbol;
		if ((symbol = value) instanceof FuSymbolReference) {
			let enu;
			if ((enu = symbol.symbol.parent) instanceof FuEnum && GenJava.#isJavaEnum(enu)) {
				this.writeUppercaseWithUnderscores(symbol.name);
				return;
			}
			let klass;
			if ((klass = symbol.symbol) instanceof FuClass) {
				this.write(klass.name);
				this.write(" _");
				return;
			}
		}
		super.writeSwitchCaseValue(statement, value);
	}

	visitSwitch(statement)
	{
		if (!statement.isTypeMatching() && statement.hasWhen()) {
			if (statement.cases.some(kase => FuSwitch.hasEarlyBreakAndContinue(kase.body)) || FuSwitch.hasEarlyBreakAndContinue(statement.defaultBody)) {
				this.writeSwitchLabel(statement);
				this.writeSwitchAsIfs(statement, false);
			}
			else
				this.writeSwitchAsIfs(statement, true);
		}
		else
			super.visitSwitch(statement);
	}

	#createJavaFile(className)
	{
		this.createFile(this.#outputFile, className + ".java");
		if (this.#namespace.length != 0) {
			this.write("package ");
			this.write(this.#namespace);
			this.writeCharLine(59);
		}
	}

	visitEnumValue(konst, previous)
	{
		this.writeDoc(konst.documentation);
		this.write("int ");
		this.writeUppercaseWithUnderscores(konst.name);
		this.write(" = ");
		let imp;
		if ((imp = konst.value) instanceof FuImplicitEnumValue)
			this.visitLiteralLong(BigInt(imp.value), FuPriority.PRIMARY);
		else
			konst.value.accept(this, FuPriority.ARGUMENT);
		this.writeCharLine(59);
	}

	writeEnum(enu)
	{
		this.#createJavaFile(enu.name);
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		this.writePublic(enu);
		let javaEnum = GenJava.#isJavaEnum(enu);
		this.write(javaEnum ? "enum " : "interface ");
		this.writeLine(enu.name);
		this.openBlock();
		if (javaEnum) {
			for (let symbol = enu.getFirstValue();;) {
				this.writeDoc(symbol.documentation);
				this.writeUppercaseWithUnderscores(symbol.name);
				symbol = symbol.next;
				if (symbol == null)
					break;
				this.writeCharLine(44);
			}
			this.writeNewLine();
		}
		else
			enu.acceptValues(this);
		this.closeBlock();
		this.closeFile();
	}

	#writeSignature(method, paramCount)
	{
		this.writeNewLine();
		this.writeMethodDoc(method);
		this.#writeVisibility(method.visibility);
		switch (method.callType) {
		case FuCallType.STATIC:
			this.write("static ");
			break;
		case FuCallType.VIRTUAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.OVERRIDE:
			this.write("@Override ");
			break;
		case FuCallType.NORMAL:
			if (method.visibility != FuVisibility.PRIVATE)
				this.write("final ");
			break;
		case FuCallType.SEALED:
			this.write("final @Override ");
			break;
		default:
			throw new Error();
		}
		if (method.id == FuId.MAIN)
			this.write("void main");
		else
			this.writeTypeAndName(method);
		this.writeChar(40);
		if (method.id == FuId.MAIN && paramCount == 0)
			this.write("String[] args");
		else {
			let param = method.firstParameter();
			for (let i = 0; i < paramCount; i++) {
				if (i > 0)
					this.write(", ");
				this.writeTypeAndName(param);
				param = param.nextVar();
			}
		}
		this.writeChar(41);
		let separator = " throws ";
		for (const exception of method.throws) {
			this.write(separator);
			this.writeExceptionClass(exception.symbol);
			separator = ", ";
		}
	}

	#writeOverloads(method, paramCount)
	{
		if (paramCount + 1 < method.getParametersCount())
			this.#writeOverloads(method, paramCount + 1);
		this.#writeSignature(method, paramCount);
		this.writeNewLine();
		this.openBlock();
		if (method.type.id != FuId.VOID_TYPE)
			this.write("return ");
		this.writeName(method);
		this.writeChar(40);
		let param = method.firstParameter();
		for (let i = 0; i < paramCount; i++) {
			this.writeName(param);
			this.write(", ");
			param = param.nextVar();
		}
		this.writeCoerced(param.type, param.value, FuPriority.ARGUMENT);
		this.writeLine(");");
		this.closeBlock();
	}

	writeConst(konst)
	{
		this.writeNewLine();
		this.writeDoc(konst.documentation);
		this.#writeVisibility(konst.visibility);
		this.write("static final ");
		this.writeTypeAndName(konst);
		this.write(" = ");
		this.writeCoercedExpr(konst.type, konst.value);
		this.writeCharLine(59);
	}

	writeField(field)
	{
		this.writeDoc(field.documentation);
		this.#writeVisibility(field.visibility);
		this.writeVar(field);
		this.writeCharLine(59);
	}

	writeMethod(method)
	{
		this.#writeSignature(method, method.getParametersCount());
		this.writeBody(method);
		let i = 0;
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			if (param.value != null) {
				this.#writeOverloads(method, i);
				break;
			}
			i++;
		}
	}

	writeClass(klass, program)
	{
		this.openStringWriter();
		this.writeDoc(klass.documentation);
		this.writePublic(klass);
		switch (klass.callType) {
		case FuCallType.NORMAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.STATIC:
		case FuCallType.SEALED:
			this.write("final ");
			break;
		default:
			throw new Error();
		}
		this.openClass(klass, "", " extends ");
		if (klass.callType == FuCallType.STATIC) {
			this.write("private ");
			this.write(klass.name);
			this.writeLine("()");
			this.openBlock();
			this.closeBlock();
		}
		else if (this.needsConstructor(klass)) {
			if (klass.constructor_ != null) {
				this.writeDoc(klass.constructor_.documentation);
				this.#writeVisibility(klass.constructor_.visibility);
			}
			this.write(klass.name);
			this.writeLine("()");
			this.openBlock();
			this.writeConstructorBody(klass);
			this.closeBlock();
		}
		else if (klass.id == FuId.EXCEPTION_CLASS) {
			this.writeExceptionConstructor(klass, "() { }");
			this.writeExceptionConstructor(klass, "(String message) { super(message); }");
			this.writeExceptionConstructor(klass, "(String message, Throwable cause) { super(message, cause); }");
			this.writeExceptionConstructor(klass, "(Throwable cause) { super(cause); }");
		}
		this.writeMembers(klass, true);
		this.closeBlock();
		this.#createJavaFile(klass.name);
		this.writeTopLevelNatives(program);
		this.writeIncludes("import ", ";");
		this.writeNewLine();
		this.closeStringWriter();
		this.closeFile();
	}

	#writePriorityQueue()
	{
		this.#createJavaFile("FuPriorityQueueEntry");
		this.writeLine("class FuPriorityQueueEntry<TElement, TPriority extends Comparable<TPriority>>");
		this.writeLine("\timplements Comparable<FuPriorityQueueEntry<TElement, TPriority>>");
		this.openBlock();
		this.writeLine("private final TElement element;");
		this.writeLine("private final TPriority priority;");
		this.writeNewLine();
		this.writeLine("public FuPriorityQueueEntry(TElement element, TPriority priority)");
		this.openBlock();
		this.writeLine("this.element = element;");
		this.writeLine("this.priority = priority;");
		this.closeBlock();
		this.writeNewLine();
		this.writeLine("public TElement get()");
		this.openBlock();
		this.writeLine("return element;");
		this.closeBlock();
		this.writeNewLine();
		this.writeLine("public int compareTo(FuPriorityQueueEntry<TElement, TPriority> o)");
		this.openBlock();
		this.writeLine("return priority.compareTo(o.priority);");
		this.closeBlock();
		this.closeBlock();
		this.closeFile();
	}

	#writeJsonElement(program)
	{
		for (const klass of program.system.jsonClasses)
			this.writeClass(klass, program);
	}

	#writeResources()
	{
		this.#createJavaFile("FuResource");
		this.writeLine("import java.io.DataInputStream;");
		this.writeLine("import java.io.InputStream;");
		this.writeLine("import java.io.IOException;");
		this.writeNewLine();
		this.writeLine("class FuResource");
		this.openBlock();
		this.writeLine("static byte[] getByteArray(String name, int length)");
		this.openBlock();
		this.writeLine("InputStream is = FuResource.class.getResourceAsStream(name);");
		this.writeLine("if (is == null)");
		this.writeLine("\tthrow new RuntimeException(\"Missing resource: \" + name);");
		this.writeLine("DataInputStream dis = new DataInputStream(is);");
		this.writeLine("byte[] result = new byte[length];");
		this.write("try ");
		this.openBlock();
		this.write("try ");
		this.openBlock();
		this.writeLine("dis.readFully(result);");
		this.closeBlock();
		this.write("finally ");
		this.openBlock();
		this.writeLine("dis.close();");
		this.closeBlock();
		this.closeBlock();
		this.write("catch (IOException e) ");
		this.openBlock();
		this.writeLine("throw new RuntimeException();");
		this.closeBlock();
		this.writeLine("return result;");
		this.closeBlock();
		this.closeBlock();
		this.closeFile();
	}

	writeProgram(program, outputFile, namespace)
	{
		this.#outputFile = outputFile;
		this.#namespace = namespace;
		this.#hasPriorityQueue = false;
		this.#hasJsonElement = false;
		this.writeTypes(program);
		if (this.#hasPriorityQueue)
			this.#writePriorityQueue();
		if (this.#hasJsonElement)
			this.#writeJsonElement(program);
		if (Object.keys(program.resources).length > 0)
			this.#writeResources();
	}
}

export class GenJsNoModule extends GenBase
{
	#stringWriter = false;
	#consoleReadLine = false;

	getTargetName()
	{
		return "JavaScript";
	}

	#writeCamelCaseNotKeyword(name)
	{
		this.writeCamelCase(name);
		switch (name) {
		case "Arguments":
		case "Constructor":
		case "arguments":
		case "await":
		case "catch":
		case "debugger":
		case "delete":
		case "export":
		case "extends":
		case "finally":
		case "function":
		case "implements":
		case "import":
		case "instanceof":
		case "interface":
		case "let":
		case "package":
		case "private":
		case "super":
		case "try":
		case "typeof":
		case "var":
		case "with":
		case "yield":
			this.writeChar(95);
			break;
		default:
			break;
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType)
			this.write(symbol.name);
		else if (symbol instanceof FuConst) {
			const konst = symbol;
			if (konst.visibility == FuVisibility.PRIVATE)
				this.writeChar(35);
			this.writeUppercaseConstName(konst);
		}
		else if (symbol instanceof FuVar)
			this.#writeCamelCaseNotKeyword(symbol.name);
		else if (symbol instanceof FuMember) {
			const member = symbol;
			if (member.visibility == FuVisibility.PRIVATE) {
				this.writeChar(35);
				this.writeCamelCase(symbol.name);
				if (symbol.name == "Constructor")
					this.writeChar(95);
			}
			else
				this.#writeCamelCaseNotKeyword(symbol.name);
		}
		else
			throw new Error();
	}

	writeTypeAndName(value)
	{
		this.writeName(value);
	}

	writeArrayElementType(type)
	{
		switch (type.id) {
		case FuId.S_BYTE_RANGE:
			this.write("Int8");
			break;
		case FuId.BYTE_RANGE:
			this.write("Uint8");
			break;
		case FuId.SHORT_RANGE:
			this.write("Int16");
			break;
		case FuId.U_SHORT_RANGE:
			this.write("Uint16");
			break;
		case FuId.INT_TYPE:
		case FuId.N_INT_TYPE:
			this.write("Int32");
			break;
		case FuId.LONG_TYPE:
			this.write("BigInt64");
			break;
		case FuId.FLOAT_TYPE:
			this.write("Float32");
			break;
		case FuId.DOUBLE_TYPE:
			this.write("Float64");
			break;
		default:
			throw new Error();
		}
	}

	visitAggregateInitializer(expr)
	{
		let array = expr.type;
		let numeric = false;
		let number;
		if ((number = array.getElementType()) instanceof FuNumericType) {
			this.write("new ");
			this.writeArrayElementType(number);
			this.write("Array(");
			numeric = true;
		}
		this.write("[ ");
		this.writeCoercedLiterals(null, expr.items);
		this.write(" ]");
		if (numeric)
			this.writeChar(41);
	}

	writeNew(klass, parent)
	{
		switch (klass.class.id) {
		case FuId.LIST_CLASS:
		case FuId.QUEUE_CLASS:
		case FuId.STACK_CLASS:
			this.write("[]");
			break;
		case FuId.HASH_SET_CLASS:
		case FuId.SORTED_SET_CLASS:
			this.write("new Set()");
			break;
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
			this.write("{}");
			break;
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.write("new Map()");
			break;
		case FuId.LOCK_CLASS:
			this.notSupported(klass, "Lock");
			break;
		default:
			this.write("new ");
			if (klass.class.id == FuId.STRING_WRITER_CLASS)
				this.#stringWriter = true;
			this.write(klass.class.name);
			this.write("()");
			break;
		}
	}

	writeNewWithFields(type, init)
	{
		this.write("Object.assign(");
		this.writeNew(type, FuPriority.ARGUMENT);
		this.writeChar(44);
		this.writeObjectLiteral(init, ": ");
		this.writeChar(41);
	}

	writeVar(def)
	{
		this.write(def.type.isFinal() && !def.isAssignableStorage() ? "const " : "let ");
		super.writeVar(def);
	}

	#writeInterpolatedLiteral(s)
	{
		let i = 0;
		for (const c of s) {
			i++;
			if (c.codePointAt(0) == 96 || (c.codePointAt(0) == 36 && i < s.length && s.charCodeAt(i) == 123))
				this.writeChar(92);
			this.writeChar(c.codePointAt(0));
		}
	}

	visitInterpolatedString(expr, parent)
	{
		if (expr.isToString(117)) {
			this.writeCall("String.fromCodePoint", expr.parts[0].argument);
			return;
		}
		this.writeChar(96);
		for (const part of expr.parts) {
			this.#writeInterpolatedLiteral(part.prefix);
			this.write("${");
			if (part.width != 0 || part.format != 32) {
				if (part.format == 85 || part.format == 117)
					this.writeCall("String.fromCodePoint", part.argument);
				else {
					if (part.argument instanceof FuLiteralLong || part.argument instanceof FuPrefixExpr) {
						this.writeChar(40);
						part.argument.accept(this, FuPriority.PRIMARY);
						this.writeChar(41);
					}
					else
						part.argument.accept(this, FuPriority.PRIMARY);
					if (part.argument.type instanceof FuNumericType) {
						switch (part.format) {
						case 69:
							this.write(".toExponential(");
							if (part.precision >= 0)
								this.visitLiteralLong(BigInt(part.precision), FuPriority.ARGUMENT);
							this.write(").toUpperCase()");
							break;
						case 101:
							this.write(".toExponential(");
							if (part.precision >= 0)
								this.visitLiteralLong(BigInt(part.precision), FuPriority.ARGUMENT);
							this.writeChar(41);
							break;
						case 70:
						case 102:
							this.write(".toFixed(");
							if (part.precision >= 0)
								this.visitLiteralLong(BigInt(part.precision), FuPriority.ARGUMENT);
							this.writeChar(41);
							break;
						case 88:
							this.write(".toString(16).toUpperCase()");
							break;
						case 120:
							this.write(".toString(16)");
							break;
						default:
							this.write(".toString()");
							break;
						}
						if (part.precision >= 0) {
							switch (part.format) {
							case 68:
							case 100:
							case 88:
							case 120:
								this.write(".padStart(");
								this.visitLiteralLong(BigInt(part.precision), FuPriority.ARGUMENT);
								this.write(", \"0\")");
								break;
							default:
								break;
							}
						}
					}
				}
				if (part.width > 0) {
					this.write(".padStart(");
					this.visitLiteralLong(BigInt(part.width), FuPriority.ARGUMENT);
					this.writeChar(41);
				}
				else if (part.width < 0) {
					this.write(".padEnd(");
					this.visitLiteralLong(BigInt(-part.width), FuPriority.ARGUMENT);
					this.writeChar(41);
				}
			}
			else
				part.argument.accept(this, FuPriority.ARGUMENT);
			this.writeChar(125);
		}
		this.#writeInterpolatedLiteral(expr.suffix);
		this.writeChar(96);
	}

	writeLocalName(symbol, parent)
	{
		let member;
		if ((member = symbol) instanceof FuMember) {
			if (!member.isStatic())
				this.write("this");
			else if (this.currentMethod != null)
				this.write(this.currentMethod.parent.name);
			else {
				let konst;
				if ((konst = symbol) instanceof FuConst) {
					if (konst.value instanceof FuImplicitEnumValue)
						this.writeUppercaseWithUnderscores(konst.name);
					else
						konst.value.accept(this, parent);
					return;
				}
				else
					throw new Error();
			}
			this.writeChar(46);
		}
		this.writeName(symbol);
		let forEach;
		if ((forEach = symbol.parent) instanceof FuForeach && forEach.collection.type instanceof FuStringType) {
			this.write(".codePointAt(0)");
			this.writeNonNullOp();
		}
	}

	writeCoercedInternal(type, expr, parent)
	{
		if (type instanceof FuNumericType) {
			if (type.id == FuId.LONG_TYPE) {
				if (expr instanceof FuLiteralLong) {
					expr.accept(this, FuPriority.PRIMARY);
					this.writeChar(110);
					return;
				}
				if (expr.type.id != FuId.LONG_TYPE) {
					this.writeCall("BigInt", expr);
					return;
				}
			}
			else if (expr.type.id == FuId.LONG_TYPE) {
				this.writeCall("Number", expr);
				return;
			}
		}
		expr.accept(this, parent);
	}

	writeNotPromoted(type, expr)
	{
		this.writeCoercedInternal(type, expr, FuPriority.ARGUMENT);
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		if (elementType instanceof FuStorageType) {
			this.write("Array.from({ length: ");
			lengthExpr.accept(this, FuPriority.ARGUMENT);
			this.write(" }, () => ");
			this.writeNewStorage(elementType);
			this.writeChar(41);
		}
		else {
			this.write("new ");
			if (elementType instanceof FuNumericType)
				this.writeArrayElementType(elementType);
			this.writeCall("Array", lengthExpr);
		}
	}

	hasInitCode(def)
	{
		return false;
	}

	writeInitCode(def)
	{
	}

	writeResource(name, length)
	{
		this.write("Fu.");
		this.writeResourceName(name);
	}

	#writeProperty(expr, s)
	{
		expr.accept(this, FuPriority.PRIMARY);
		this.writeMemberOp(expr, null);
		this.write(s);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.write("process.stderr");
			break;
		case FuId.CONSOLE_OUT:
			this.write("process.stdout");
			break;
		case FuId.LIST_COUNT:
		case FuId.QUEUE_COUNT:
		case FuId.STACK_COUNT:
			this.#writeProperty(expr.left, "length");
			break;
		case FuId.HASH_SET_COUNT:
		case FuId.SORTED_SET_COUNT:
		case FuId.ORDERED_DICTIONARY_COUNT:
			this.#writeProperty(expr.left, "size");
			break;
		case FuId.DICTIONARY_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
			this.writeCall("Object.keys", expr.left);
			this.write(".length");
			break;
		case FuId.MATCH_START:
			this.#writeProperty(expr.left, "index");
			break;
		case FuId.MATCH_END:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			this.writePostfix(expr.left, ".index + ");
			this.writePostfix(expr.left, "[0].length");
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.MATCH_LENGTH:
			this.writePostfix(expr.left, "[0].length");
			break;
		case FuId.MATCH_VALUE:
			this.writePostfix(expr.left, "[0]");
			break;
		case FuId.MATH_NA_N:
			this.write("NaN");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.write("-Infinity");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.write("Infinity");
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	writeStringLength(expr)
	{
		this.#writeProperty(expr, "length");
	}

	writeCharAt(expr)
	{
		this.writeMethodCall(expr.left, "charCodeAt", expr.right);
	}

	writeBinaryOperand(expr, parent, binary)
	{
		this.writeCoerced(binary.isRel() ? expr.type : binary.type, expr, parent);
	}

	#writeSlice(array, offset, length, parent, method)
	{
		if (this.isWholeArray(array, offset, length))
			array.accept(this, parent);
		else {
			this.#writeProperty(array, method);
			this.writeChar(40);
			this.writeStartEnd(offset, length);
			this.writeChar(41);
		}
	}

	writeNonNullOp()
	{
	}

	writeDictionaryClearCast(obj)
	{
	}

	#endWrite(arg)
	{
		if (arg.type instanceof FuStringType)
			arg.accept(this, FuPriority.ARGUMENT);
		else
			this.writeCall("String", arg);
		this.writeChar(41);
	}

	#writeWriteLine(method, args)
	{
		this.write(method);
		this.writeChar(40);
		if (args.length == 0)
			this.write("\"\"");
		else if (args[0].type.id == FuId.LONG_TYPE)
			this.writeCall("String", args[0]);
		else
			args[0].accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	static #isIdentifier(s)
	{
		if (s.length == 0 || s.charCodeAt(0) < 65)
			return false;
		for (const c of s) {
			if (!FuLexer.isLetterOrDigit(c.codePointAt(0)))
				return false;
		}
		return true;
	}

	#writeNewRegex(args, argIndex)
	{
		let pattern = args[argIndex];
		let literal;
		if ((literal = pattern) instanceof FuLiteralString) {
			this.writeRegexLiteral(literal.value);
			this.writeRegexOptions(args, "", "", "", "i", "m", "s");
		}
		else {
			this.write("new RegExp(");
			pattern.accept(this, FuPriority.ARGUMENT);
			this.writeRegexOptions(args, ", \"", "", "\"", "i", "m", "s");
			this.writeChar(41);
		}
	}

	#writeTypeofEquals(obj, name, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		this.write("typeof(");
		obj.accept(this, FuPriority.ARGUMENT);
		this.write(") == \"");
		this.write(name);
		this.writeChar(34);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	static #hasLong(args)
	{
		return args.some(arg => arg.type.id == FuId.LONG_TYPE);
	}

	#writeMathMaxMin(method, name, op, args)
	{
		if (GenJsNoModule.#hasLong(args)) {
			this.write("((x, y) => x ");
			this.writeChar(op);
			this.write(" y ? x : y)");
			this.writeInParentheses(args);
		}
		else
			this.writeCall(name, args[0], args[1]);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.STRING_ENDS_WITH:
		case FuId.STRING_INDEX_OF:
		case FuId.STRING_LAST_INDEX_OF:
		case FuId.STRING_STARTS_WITH:
		case FuId.ARRAY_SORT_ALL:
		case FuId.LIST_INDEX_OF:
		case FuId.STACK_PUSH:
		case FuId.STACK_POP:
		case FuId.HASH_SET_ADD:
		case FuId.HASH_SET_CLEAR:
		case FuId.SORTED_SET_ADD:
		case FuId.SORTED_SET_CLEAR:
		case FuId.ORDERED_DICTIONARY_CLEAR:
		case FuId.STRING_WRITER_CLEAR:
		case FuId.STRING_WRITER_TO_STRING:
		case FuId.MATH_METHOD:
		case FuId.MATH_LOG2:
		case FuId.MATH_ROUND:
		case FuId.MATH_SQRT:
			if (obj == null)
				this.writeLocalName(method, FuPriority.PRIMARY);
			else {
				if (GenJsNoModule.isReferenceTo(obj, FuId.BASE_PTR))
					this.write("super.");
				else {
					obj.accept(this, FuPriority.PRIMARY);
					this.writeMemberOp(obj, null);
				}
				this.writeName(method);
			}
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			args[0].accept(this, parent);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeEnumHasFlag(obj, args, parent);
			break;
		case FuId.ENUM_TO_INT:
			obj.accept(this, parent);
			break;
		case FuId.INT_TRY_PARSE:
		case FuId.N_INT_TRY_PARSE:
			this.write("(() => { const fuparsed = parseInt(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeTryParseRadix(args);
			this.write("); ");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = isNaN(fuparsed) ? 0 : fuparsed; return !isNaN(fuparsed); })()");
			break;
		case FuId.LONG_TRY_PARSE:
			if (args.length != 1)
				this.notSupported(args[1], "Radix");
			this.write("(() => { try { ");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = BigInt(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("); return true; } catch { ");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = 0n; return false; }})()");
			break;
		case FuId.FLOAT_TRY_PARSE:
		case FuId.DOUBLE_TRY_PARSE:
			this.write("(() => { const fuparsed = parseFloat(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("); ");
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = isNaN(fuparsed) ? 0 : fuparsed; return !isNaN(fuparsed); })()");
			break;
		case FuId.STRING_CONTAINS:
		case FuId.ARRAY_CONTAINS:
		case FuId.LIST_CONTAINS:
			this.writeMethodCall(obj, "includes", args[0]);
			break;
		case FuId.STRING_REPLACE:
			this.writeMethodCall(obj, "replaceAll", args[0], args[1]);
			break;
		case FuId.STRING_SUBSTRING:
			this.#writeProperty(obj, "substring(");
			args[0].accept(this, FuPriority.ARGUMENT);
			if (args.length == 2) {
				this.write(", ");
				this.writeAdd(args[0], args[1]);
			}
			this.writeChar(41);
			break;
		case FuId.STRING_TO_LOWER:
			this.#writeProperty(obj, "toLowerCase()");
			break;
		case FuId.STRING_TO_UPPER:
			this.#writeProperty(obj, "toUpperCase()");
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			this.#writeProperty(obj, "fill(");
			args[0].accept(this, FuPriority.ARGUMENT);
			if (args.length == 3) {
				this.write(", ");
				this.writeStartEnd(args[1], args[2]);
			}
			this.writeChar(41);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			args[1].accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(args[1], null);
			if (obj.type.asClassType().getElementType() instanceof FuNumericType) {
				this.write("set(");
				this.#writeSlice(obj, args[0], args[3], FuPriority.ARGUMENT, method.id == FuId.ARRAY_COPY_TO ? "subarray" : "slice");
				if (!args[2].isLiteralZero()) {
					this.write(", ");
					args[2].accept(this, FuPriority.ARGUMENT);
				}
			}
			else {
				this.write("splice(");
				args[2].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
				args[3].accept(this, FuPriority.ARGUMENT);
				this.write(", ...");
				this.#writeSlice(obj, args[0], args[3], FuPriority.PRIMARY, "slice");
			}
			this.writeChar(41);
			break;
		case FuId.ARRAY_SORT_PART:
			this.#writeProperty(obj, "subarray(");
			this.writeStartEnd(args[0], args[1]);
			this.write(").sort()");
			break;
		case FuId.LIST_ADD:
			this.writeListAdd(obj, "push", args);
			break;
		case FuId.LIST_ADD_RANGE:
			this.#writeProperty(obj, "push(...");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.LIST_ALL:
			this.writeMethodCall(obj, "every", args[0]);
			break;
		case FuId.LIST_ANY:
			this.writeMethodCall(obj, "some", args[0]);
			break;
		case FuId.LIST_CLEAR:
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_CLEAR:
			this.#writeProperty(obj, "length = 0");
			break;
		case FuId.LIST_INSERT:
			this.writeListInsert(obj, "splice", args, ", 0, ");
			break;
		case FuId.LIST_LAST:
		case FuId.STACK_PEEK:
			this.#writeProperty(obj, "at(-1)");
			this.writeNonNullOp();
			break;
		case FuId.LIST_REMOVE_AT:
			this.#writeProperty(obj, "splice(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", 1)");
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.writeMethodCall(obj, "splice", args[0], args[1]);
			break;
		case FuId.LIST_SORT_ALL:
			this.#writeProperty(obj, "sort((a, b) => a - b)");
			break;
		case FuId.LIST_SORT_PART:
			this.#writeProperty(obj, "splice(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ...");
			this.#writeSlice(obj, args[0], args[1], FuPriority.PRIMARY, "slice");
			this.write(".sort((a, b) => a - b))");
			break;
		case FuId.QUEUE_DEQUEUE:
			this.#writeProperty(obj, "shift()");
			break;
		case FuId.QUEUE_ENQUEUE:
			this.writeMethodCall(obj, "push", args[0]);
			break;
		case FuId.QUEUE_PEEK:
			this.writePostfix(obj, "[0]");
			break;
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
		case FuId.ORDERED_DICTIONARY_CONTAINS_KEY:
			this.writeMethodCall(obj, "has", args[0]);
			break;
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_REMOVE:
		case FuId.ORDERED_DICTIONARY_REMOVE:
			this.writeMethodCall(obj, "delete", args[0]);
			break;
		case FuId.DICTIONARY_ADD:
			this.writeDictionaryAdd(obj, args);
			break;
		case FuId.DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
			this.write("for (const key in ");
			obj.accept(this, FuPriority.ARGUMENT);
			this.writeCharLine(41);
			this.write("\tdelete ");
			this.writePostfix(obj, "[key");
			this.writeDictionaryClearCast(obj);
			this.writeChar(93);
			break;
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
			this.writeMethodCall(obj, "hasOwnProperty", args[0]);
			break;
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_REMOVE:
			this.write("delete ");
			this.writeIndexing(obj, args[0]);
			break;
		case FuId.TEXT_WRITER_FLUSH:
			break;
		case FuId.TEXT_WRITER_WRITE:
			this.#writeProperty(obj, "write(");
			this.#endWrite(args[0]);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
			this.writeMethodCall(obj, "write(String.fromCharCode", args[0]);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			this.writeMethodCall(obj, "write(String.fromCodePoint", args[0]);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			if (GenJsNoModule.isReferenceTo(obj, FuId.CONSOLE_ERROR))
				this.#writeWriteLine("console.error", args);
			else if (GenJsNoModule.isReferenceTo(obj, FuId.CONSOLE_OUT))
				this.#writeWriteLine("console.log", args);
			else {
				this.#writeProperty(obj, "write(");
				if (args.length != 0) {
					args[0].accept(this, FuPriority.ADD);
					this.write(" + ");
				}
				this.write("\"\\n\")");
			}
			break;
		case FuId.CONSOLE_READ_LINE:
			this.#consoleReadLine = true;
			this.write("readLineSync()");
			break;
		case FuId.CONSOLE_WRITE:
			this.write("process.stdout.write(");
			this.#endWrite(args[0]);
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.#writeWriteLine("console.log", args);
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.write("new ");
			this.writeArrayElementType(type);
			this.write("Array(new ");
			this.writeArrayElementType(method.firstParameter().type);
			this.write("Array([ ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(" ]).buffer)[0]");
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.write("btoa(String.fromCodePoint(...");
			this.#writeSlice(args[0], args[1], args[2], FuPriority.PRIMARY, "subarray");
			this.write("))");
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.write("new TextEncoder().encode(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(").length");
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.writeCall("new TextEncoder().encode", args[0]);
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.write("new TextEncoder().encodeInto(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			if (args[2].isLiteralZero())
				args[1].accept(this, FuPriority.ARGUMENT);
			else
				this.writeMethodCall(args[1], "subarray", args[2]);
			this.writeChar(41);
			break;
		case FuId.U_T_F8_GET_STRING:
			this.write("new TextDecoder().decode(");
			this.#writeSlice(args[0], args[1], args[2], FuPriority.ARGUMENT, "subarray");
			this.writeChar(41);
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			if (parent > FuPriority.COND_OR)
				this.writeChar(40);
			let literal;
			if ((literal = args[0]) instanceof FuLiteralString && GenJsNoModule.#isIdentifier(literal.value)) {
				this.write("process.env.");
				this.write(literal.value);
			}
			else {
				this.write("process.env[");
				args[0].accept(this, FuPriority.ARGUMENT);
				this.writeChar(93);
			}
			this.write(" ?? null");
			if (parent > FuPriority.COND_OR)
				this.writeChar(41);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.write("BigInt(Date.now())");
			break;
		case FuId.REGEX_COMPILE:
			this.#writeNewRegex(args, 0);
			break;
		case FuId.REGEX_ESCAPE:
			this.writeCall("RegExp.escape", args[0]);
			break;
		case FuId.REGEX_IS_MATCH_STR:
			this.#writeNewRegex(args, 1);
			this.writeCall(".test", args[0]);
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			this.writeMethodCall(obj, "test", args[0]);
			break;
		case FuId.MATCH_FIND_STR:
		case FuId.MATCH_FIND_REGEX:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.writeChar(40);
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			if (method.id == FuId.MATCH_FIND_STR)
				this.#writeNewRegex(args, 1);
			else
				args[1].accept(this, FuPriority.PRIMARY);
			this.writeCall(".exec", args[0]);
			this.writeNonNullOp();
			this.write(") != null");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writeIndexing(obj, args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
			this.writeCall("JSON.parse", args[0]);
			break;
		case FuId.JSON_ELEMENT_IS_OBJECT:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.writePostfix(obj, "?.constructor == Object");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.JSON_ELEMENT_IS_ARRAY:
			this.writeCall("Array.isArray", obj);
			break;
		case FuId.JSON_ELEMENT_IS_STRING:
			this.#writeTypeofEquals(obj, "string", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NUMBER:
			this.#writeTypeofEquals(obj, "number", parent);
			break;
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
			this.#writeTypeofEquals(obj, "boolean", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NULL:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			obj.accept(this, FuPriority.EQUALITY);
			this.write(" === null");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			obj.accept(this, parent);
			break;
		case FuId.MATH_ABS:
			this.writeCall(args[0].type.id == FuId.LONG_TYPE ? "(x => x < 0n ? -x : x)" : "Math.abs", args[0]);
			break;
		case FuId.MATH_CEILING:
			this.writeCall("Math.ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
			if (GenJsNoModule.#hasLong(args)) {
				this.write("((x, min, max) => x < min ? min : x > max ? max : x)");
				this.writeInParentheses(args);
			}
			else {
				this.write("Math.min(Math.max(");
				this.writeClampAsMinMax(args);
			}
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			if (parent > FuPriority.ADD)
				this.writeChar(40);
			args[0].accept(this, FuPriority.MUL);
			this.write(" * ");
			args[1].accept(this, FuPriority.MUL);
			this.write(" + ");
			args[2].accept(this, FuPriority.ADD);
			if (parent > FuPriority.ADD)
				this.writeChar(41);
			break;
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_NA_N:
			this.writeCamelCase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_IS_INFINITY:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.writeCall("Math.abs", args[0]);
			this.write(" == Infinity");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.MATH_MAX:
			this.#writeMathMaxMin(method, "Math.max", 62, args);
			break;
		case FuId.MATH_MIN:
			this.#writeMathMaxMin(method, "Math.min", 60, args);
			break;
		case FuId.MATH_TRUNCATE:
			this.writeCall("Math.trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeAssign(expr, parent)
	{
		let indexing;
		let dict;
		if ((indexing = expr.left) instanceof FuBinaryExpr && indexing.op == FuToken.LEFT_BRACKET && (dict = indexing.left.type) instanceof FuClassType && dict.class.id == FuId.ORDERED_DICTIONARY_CLASS)
			this.writeMethodCall(indexing.left, "set", indexing.right, expr.right);
		else
			super.writeAssign(expr, parent);
	}

	writeOpAssignRight(expr)
	{
		this.writeCoerced(expr.left.type, expr.right, FuPriority.ARGUMENT);
	}

	writeIndexingExpr(expr, parent)
	{
		let dict;
		if ((dict = expr.left.type) instanceof FuClassType && dict.class.id == FuId.ORDERED_DICTIONARY_CLASS)
			this.writeMethodCall(expr.left, "get", expr.right);
		else
			super.writeIndexingExpr(expr, parent);
	}

	getIsOperator()
	{
		return " instanceof ";
	}

	writeBoolAndOr(expr)
	{
		this.write("!!");
		super.visitBinaryExpr(expr, FuPriority.PRIMARY);
	}

	#writeBoolAndOrAssign(expr, parent)
	{
		expr.right.accept(this, parent);
		this.writeCharLine(41);
		this.writeChar(9);
		expr.left.accept(this, FuPriority.ASSIGN);
	}

	#writeIsVar(switchVar, expr, name, klass, parent)
	{
		if (parent > FuPriority.REL)
			this.writeChar(40);
		if (name != null) {
			this.writeChar(40);
			this.#writeCamelCaseNotKeyword(name);
			this.write(" = ");
			this.writeExprOrSwitchValue(switchVar, expr, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
		else
			this.writeExprOrSwitchValue(switchVar, expr, FuPriority.REL);
		this.write(" instanceof ");
		this.write(klass.name);
		if (parent > FuPriority.REL)
			this.writeChar(41);
	}

	visitBinaryExpr(expr, parent)
	{
		let def;
		if (expr.op == FuToken.SLASH && expr.type instanceof FuIntegerType && expr.type.id != FuId.LONG_TYPE) {
			if (parent > FuPriority.OR)
				this.writeChar(40);
			expr.left.accept(this, FuPriority.MUL);
			this.write(" / ");
			expr.right.accept(this, FuPriority.PRIMARY);
			this.write(" | 0");
			if (parent > FuPriority.OR)
				this.writeChar(41);
		}
		else if ((expr.op == FuToken.AND && expr.type.id == FuId.BOOL_TYPE) || (expr.op == FuToken.OR && expr.type.id == FuId.BOOL_TYPE))
			this.writeBoolAndOr(expr);
		else if (expr.op == FuToken.XOR && expr.type.id == FuId.BOOL_TYPE)
			this.writeEqual(expr.left, expr.right, parent, true);
		else if (expr.op == FuToken.DIV_ASSIGN && expr.type instanceof FuIntegerType && expr.type.id != FuId.LONG_TYPE) {
			if (parent > FuPriority.ASSIGN)
				this.writeChar(40);
			expr.left.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			expr.left.accept(this, FuPriority.MUL);
			this.write(" / ");
			expr.right.accept(this, FuPriority.PRIMARY);
			this.write(" | 0");
			if (parent > FuPriority.ASSIGN)
				this.writeChar(41);
		}
		else if (expr.op == FuToken.AND_ASSIGN && expr.type.id == FuId.BOOL_TYPE) {
			this.write("if (!");
			this.#writeBoolAndOrAssign(expr, FuPriority.PRIMARY);
			this.write(" = false");
		}
		else if (expr.op == FuToken.OR_ASSIGN && expr.type.id == FuId.BOOL_TYPE) {
			this.write("if (");
			this.#writeBoolAndOrAssign(expr, FuPriority.ARGUMENT);
			this.write(" = true");
		}
		else if (expr.op == FuToken.XOR_ASSIGN && expr.type.id == FuId.BOOL_TYPE) {
			expr.left.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			this.writeEqual(expr.left, expr.right, FuPriority.ARGUMENT, true);
		}
		else if (expr.op == FuToken.IS && (def = expr.right) instanceof FuVar)
			this.#writeIsVar(false, expr.left, def.name, def.type, parent);
		else
			super.visitBinaryExpr(expr, parent);
	}

	visitLambdaExpr(expr)
	{
		this.writeName(expr.first);
		this.write(" => ");
		if (GenJsNoModule.hasTemporaries(expr.body)) {
			this.openBlock();
			this.writeTemporaries(expr.body);
			this.write("return ");
			expr.body.accept(this, FuPriority.ARGUMENT);
			this.writeCharLine(59);
			this.closeBlock();
		}
		else
			expr.body.accept(this, FuPriority.STATEMENT);
	}

	startTemporaryVar(type)
	{
		throw new Error();
	}

	defineObjectLiteralTemporary(expr)
	{
	}

	writeAsType(expr, def)
	{
		expr.accept(this, FuPriority.ARGUMENT);
	}

	#writeVarCast(def, value)
	{
		this.write(def.isAssigned ? "let " : "const ");
		this.#writeCamelCaseNotKeyword(def.name);
		this.write(" = ");
		this.writeAsType(value, def);
		this.writeCharLine(59);
	}

	writeAssertCast(expr)
	{
		let def = expr.right;
		this.#writeVarCast(def, expr.left);
	}

	writeAssert(statement)
	{
		if (statement.completesNormally()) {
			this.writeTemporaries(statement.cond);
			this.write("console.assert(");
			statement.cond.accept(this, FuPriority.ARGUMENT);
			if (statement.message != null) {
				this.write(", ");
				statement.message.accept(this, FuPriority.ARGUMENT);
			}
		}
		else {
			this.write("throw new Error(");
			if (statement.message != null)
				statement.message.accept(this, FuPriority.ARGUMENT);
		}
		this.writeLine(");");
	}

	startBreakGoto()
	{
		this.write("break fuswitch");
	}

	visitForeach(statement)
	{
		this.write("for (const ");
		let klass = statement.collection.type;
		switch (klass.class.id) {
		case FuId.STRING_CLASS:
		case FuId.ARRAY_STORAGE_CLASS:
		case FuId.LIST_CLASS:
		case FuId.HASH_SET_CLASS:
			this.writeName(statement.getVar());
			this.write(" of ");
			statement.collection.accept(this, FuPriority.ARGUMENT);
			break;
		case FuId.SORTED_SET_CLASS:
			this.writeName(statement.getVar());
			this.write(" of ");
			{
				const fuSwitchValue = klass.getElementType();
				if (fuSwitchValue instanceof FuNumericType) {
					const number = klass.getElementType();
					this.write("new ");
					this.writeArrayElementType(number);
					this.write("Array(");
				}
				else if (fuSwitchValue instanceof FuEnum)
					this.write("new Int32Array(");
				else
					this.write("Array.from(");
			}
			statement.collection.accept(this, FuPriority.ARGUMENT);
			this.write(").sort()");
			break;
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.writeChar(91);
			this.writeName(statement.getVar());
			this.write(", ");
			this.writeName(statement.getValueVar());
			this.write("] of ");
			if (klass.class.id == FuId.ORDERED_DICTIONARY_CLASS)
				statement.collection.accept(this, FuPriority.ARGUMENT);
			else {
				this.writeCall("Object.entries", statement.collection);
				{
					const fuSwitchValue = statement.getVar().type;
					if (fuSwitchValue instanceof FuStringType) {
						if (klass.class.id == FuId.SORTED_DICTIONARY_CLASS)
							this.write(".sort((a, b) => a[0].localeCompare(b[0]))");
					}
					else if (fuSwitchValue instanceof FuNumericType || fuSwitchValue instanceof FuEnum) {
						this.write(".map(e => [+e[0], e[1]])");
						if (klass.class.id == FuId.SORTED_DICTIONARY_CLASS)
							this.write(".sort((a, b) => a[0] - b[0])");
					}
					else
						throw new Error();
				}
			}
			break;
		default:
			throw new Error();
		}
		this.writeChar(41);
		this.writeChild(statement.body);
	}

	visitLock(statement)
	{
		this.notSupported(statement, "'lock'");
	}

	writeSwitchVar(expr)
	{
		this.write("const fuSwitchValue = ");
		expr.accept(this, FuPriority.ARGUMENT);
	}

	writeSwitchCaseCond(switchVar, switchValue, value, parent)
	{
		let symbol;
		if ((symbol = value) instanceof FuSymbolReference && symbol.symbol instanceof FuClass)
			this.#writeIsVar(switchVar, switchValue, null, symbol.symbol, parent);
		else if (value instanceof FuVar) {
			const def = value;
			this.#writeIsVar(switchVar, switchValue, parent == FuPriority.COND_AND ? def.name : null, def.type, parent);
		}
		else
			super.writeSwitchCaseCond(switchVar, switchValue, value, parent);
	}

	writeIfCaseBody(body, doWhile, statement, kase)
	{
		let caseVar;
		if (kase != null && (caseVar = kase.values[0]) instanceof FuVar) {
			this.writeChar(32);
			this.openBlock();
			this.#writeVarCast(caseVar, statement.value);
			this.writeFirstStatements(kase.body, FuSwitch.lengthWithoutTrailingBreak(kase.body));
			this.closeBlock();
		}
		else
			super.writeIfCaseBody(body, doWhile, statement, kase);
	}

	visitSwitch(statement)
	{
		if (statement.isTypeMatching() || statement.hasWhen()) {
			if (statement.cases.some(kase => FuSwitch.hasEarlyBreak(kase.body)) || FuSwitch.hasEarlyBreak(statement.defaultBody)) {
				this.writeSwitchLabel(statement);
				this.openBlock();
				this.writeSwitchAsIfs(statement, false);
				this.closeBlock();
			}
			else
				this.writeSwitchAsIfs(statement, false);
		}
		else
			super.visitSwitch(statement);
	}

	writeException()
	{
		this.write("Error");
	}

	startContainerType(container)
	{
		this.writeNewLine();
		this.writeDoc(container.documentation);
	}

	visitEnumValue(konst, previous)
	{
		if (previous != null)
			this.writeCharLine(44);
		this.writeDoc(konst.documentation);
		this.writeUppercaseWithUnderscores(konst.name);
		this.write(" : ");
		this.visitLiteralLong(BigInt(konst.value.intValue()), FuPriority.ARGUMENT);
	}

	writeEnum(enu)
	{
		this.startContainerType(enu);
		this.write("const ");
		this.write(enu.name);
		this.write(" = ");
		this.openBlock();
		enu.acceptValues(this);
		this.writeNewLine();
		this.closeBlock();
	}

	writeConst(konst)
	{
		if (konst.visibility != FuVisibility.PRIVATE || konst.type instanceof FuArrayStorageType) {
			this.writeNewLine();
			this.writeDoc(konst.documentation);
			this.write("static ");
			this.writeName(konst);
			this.write(" = ");
			konst.value.accept(this, FuPriority.ARGUMENT);
			this.writeCharLine(59);
		}
	}

	writeField(field)
	{
		this.writeDoc(field.documentation);
		super.writeVar(field);
		this.writeCharLine(59);
	}

	writeMethod(method)
	{
		if (method.callType == FuCallType.ABSTRACT)
			return;
		this.writeNewLine();
		this.writeMethodDoc(method);
		if (method.callType == FuCallType.STATIC)
			this.write("static ");
		this.writeName(method);
		this.writeParameters(method, method.id != FuId.MAIN);
		this.writeBody(method);
	}

	openJsClass(klass)
	{
		this.openClass(klass, "", " extends ");
		if (klass.id == FuId.EXCEPTION_CLASS) {
			this.write("name = \"");
			this.write(klass.name);
			this.writeLine("\";");
		}
	}

	writeConstructor(klass)
	{
		this.writeLine("constructor()");
		this.openBlock();
		if (klass.parent instanceof FuClass)
			this.writeLine("super();");
		this.writeConstructorBody(klass);
		this.closeBlock();
	}

	writeClass(klass, program)
	{
		if (!this.writeBaseClass(klass, program))
			return;
		this.startContainerType(klass);
		this.openJsClass(klass);
		if (this.needsConstructor(klass)) {
			if (klass.constructor_ != null)
				this.writeDoc(klass.constructor_.documentation);
			this.writeConstructor(klass);
		}
		this.writeMembers(klass, true);
		this.closeBlock();
	}

	#writeMain(main)
	{
		this.writeNewLine();
		if (main.type.id == FuId.INT_TYPE)
			this.write("process.exit(");
		this.write(main.parent.name);
		this.write(".main(");
		if (main.parameters.count() == 1)
			this.write("process.argv.slice(2)");
		if (main.type.id == FuId.INT_TYPE)
			this.writeChar(41);
		this.writeCharLine(41);
	}

	writeNamedType(name)
	{
	}

	writeLib(program)
	{
		if (this.#stringWriter) {
			this.writeNewLine();
			this.writeLine("class StringWriter");
			this.openBlock();
			this.writeLine("#buf = \"\";");
			this.writeNewLine();
			this.write("write(s");
			this.writeNamedType("string");
			this.writeChar(41);
			this.writeNamedType("void");
			this.writeNewLine();
			this.openBlock();
			this.writeLine("this.#buf += s;");
			this.closeBlock();
			this.writeNewLine();
			this.write("clear()");
			this.writeNamedType("void");
			this.writeNewLine();
			this.openBlock();
			this.writeLine("this.#buf = \"\";");
			this.closeBlock();
			this.writeNewLine();
			this.write("toString()");
			this.writeNamedType("string");
			this.writeNewLine();
			this.openBlock();
			this.writeLine("return this.#buf;");
			this.closeBlock();
			this.closeBlock();
		}
		if (this.#consoleReadLine) {
			this.writeNewLine();
			this.writeLine("import fs from \"node:fs\";");
			this.writeNewLine();
			this.write("function readLineSync()");
			this.writeNamedType("string");
			this.writeNewLine();
			this.openBlock();
			this.writeLine("const buf = Buffer.alloc(1);");
			this.writeLine("const result = [];");
			this.writeLine("while (fs.readSync(0, buf) == 1 && buf[0] != 10)");
			this.writeLine("\tresult.push(buf[0]);");
			this.writeLine("if (result.length > 0 && result.at(-1) == 13)");
			this.writeLine("\tresult.pop();");
			this.writeLine("return new TextDecoder().decode(new Uint8Array(result));");
			this.closeBlock();
		}
		if (Object.keys(program.resources).length > 0) {
			this.writeNewLine();
			this.writeLine("class Fu");
			this.openBlock();
			for (const [name, content] of Object.entries(program.resources).sort((a, b) => a[0].localeCompare(b[0]))) {
				this.write("static ");
				this.writeResourceName(name);
				this.writeLine(" = new Uint8Array([");
				this.writeChar(9);
				this.writeBytes(content);
				this.writeLine(" ]);");
			}
			this.writeNewLine();
			this.closeBlock();
		}
		if (program.main != null)
			this.#writeMain(program.main);
	}

	writeUseStrict()
	{
		this.writeNewLine();
		this.writeLine("\"use strict\";");
	}

	writeProgram(program, outputFile, namespace)
	{
		this.createFile(null, outputFile);
		this.writeUseStrict();
		this.writeTopLevelNatives(program);
		this.writeTypes(program);
		this.writeLib(program);
		this.closeFile();
	}
}

export class GenJs extends GenJsNoModule
{

	startContainerType(container)
	{
		super.startContainerType(container);
		if (container.isPublic)
			this.write("export ");
	}

	writeUseStrict()
	{
	}
}

export class GenTs extends GenJs
{
	#system;
	#genFullCode = false;

	getTargetName()
	{
		return "TypeScript";
	}

	withGenFullCode()
	{
		this.#genFullCode = true;
		return this;
	}

	visitEnumValue(konst, previous)
	{
		this.writeEnumValue(konst, this.#genFullCode);
		this.writeCharLine(44);
	}

	writeEnum(enu)
	{
		this.startContainerType(enu);
		this.write("enum ");
		this.write(enu.name);
		this.writeChar(32);
		this.openBlock();
		enu.acceptValues(this);
		this.closeBlock();
	}

	writeTypeAndName(value)
	{
		this.writeName(value);
		this.write(": ");
		this.#writeType(value.type);
	}

	#writeType(type, readOnly = false)
	{
		if (type instanceof FuNumericType)
			this.write(type.id == FuId.LONG_TYPE ? "bigint" : "number");
		else if (type instanceof FuEnum) {
			const enu = type;
			this.write(enu.id == FuId.BOOL_TYPE ? "boolean" : enu.name);
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			if (!(klass instanceof FuReadWriteClassType))
				readOnly = true;
			{
				const fuSwitchValue = klass.class.id;
				if (fuSwitchValue == FuId.STRING_CLASS)
					this.write("string");
				else if ((fuSwitchValue == FuId.ARRAY_PTR_CLASS && !(klass.getElementType() instanceof FuNumericType)) || (fuSwitchValue == FuId.ARRAY_STORAGE_CLASS && !(klass.getElementType() instanceof FuNumericType)) || fuSwitchValue == FuId.LIST_CLASS || fuSwitchValue == FuId.QUEUE_CLASS || fuSwitchValue == FuId.STACK_CLASS) {
					if (readOnly)
						this.write("readonly ");
					if (klass.getElementType().nullable)
						this.writeChar(40);
					this.#writeType(klass.getElementType());
					if (klass.getElementType().nullable)
						this.writeChar(41);
					this.write("[]");
				}
				else {
					if (readOnly && klass.class.typeParameterCount > 0)
						this.write("Readonly<");
					switch (klass.class.id) {
					case FuId.ARRAY_PTR_CLASS:
					case FuId.ARRAY_STORAGE_CLASS:
						this.writeArrayElementType(klass.getElementType());
						this.write("Array");
						break;
					case FuId.EXCEPTION_CLASS:
						this.writeExceptionClass(klass.class);
						break;
					case FuId.HASH_SET_CLASS:
					case FuId.SORTED_SET_CLASS:
						this.write("Set<");
						this.#writeType(klass.getElementType(), false);
						this.writeChar(62);
						break;
					case FuId.DICTIONARY_CLASS:
					case FuId.SORTED_DICTIONARY_CLASS:
						if (klass.getKeyType() instanceof FuEnum)
							this.write("Partial<");
						this.write("Record<");
						this.#writeType(klass.getKeyType());
						this.write(", ");
						this.#writeType(klass.getValueType());
						this.writeChar(62);
						if (klass.getKeyType() instanceof FuEnum)
							this.writeChar(62);
						break;
					case FuId.ORDERED_DICTIONARY_CLASS:
						this.write("Map<");
						this.#writeType(klass.getKeyType());
						this.write(", ");
						this.#writeType(klass.getValueType());
						this.writeChar(62);
						break;
					case FuId.REGEX_CLASS:
						this.write("RegExp");
						break;
					case FuId.MATCH_CLASS:
						this.write("RegExpMatchArray");
						break;
					case FuId.JSON_ELEMENT_CLASS:
						this.write("any");
						break;
					default:
						this.write(klass.class.name);
						break;
					}
					if (readOnly && klass.class.typeParameterCount > 0)
						this.writeChar(62);
				}
			}
			if (type.nullable)
				this.write(" | null");
		}
		else
			this.write(type.name);
	}

	writeMemberOp(left, symbol)
	{
		if (left.type != null && left.type.nullable)
			this.writeChar(33);
		this.writeChar(46);
	}

	writeIndexingInfix(collection)
	{
		if (collection.type.nullable)
			this.writeChar(33);
	}

	writeIndexingExpr(expr, parent)
	{
		let dict;
		if ((dict = expr.left.type) instanceof FuClassType && dict.class.id == FuId.ORDERED_DICTIONARY_CLASS) {
			if (parent > FuPriority.REL)
				this.writeChar(40);
			this.writeMethodCall(expr.left, "get", expr.right);
			this.write(" as ");
			this.#writeType(expr.type);
			if (parent > FuPriority.REL)
				this.writeChar(41);
		}
		else
			super.writeIndexingExpr(expr, parent);
	}

	writeBinaryOperand(expr, parent, binary)
	{
		let type = binary.type;
		if (expr.type instanceof FuNumericType && binary.isRel()) {
			type = this.#system.promoteNumericTypes(binary.left.type, binary.right.type);
		}
		this.writeCoerced(type, expr, parent);
	}

	writeEqualOperand(expr, other)
	{
		if (expr.type instanceof FuNumericType)
			this.writeCoerced(this.#system.promoteNumericTypes(expr.type, other.type), expr, FuPriority.EQUALITY);
		else
			expr.accept(this, FuPriority.EQUALITY);
	}

	writeBoolAndOr(expr)
	{
		this.write("[ ");
		expr.left.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		expr.right.accept(this, FuPriority.ARGUMENT);
		this.write(" ].");
		this.write(expr.op == FuToken.AND ? "every" : "some");
		this.write("(Boolean)");
	}

	defineIsVar(binary)
	{
		let def;
		if ((def = binary.right) instanceof FuVar) {
			this.ensureChildBlock();
			this.write("let ");
			this.writeName(def);
			this.write(": ");
			this.#writeType(binary.left.type);
			this.endStatement();
		}
	}

	writeNonNullOp()
	{
		this.writeChar(33);
	}

	writeAsType(expr, def)
	{
		expr.accept(this, FuPriority.REL);
		this.write(" as ");
		this.write(def.type.name);
	}

	writeDictionaryClearCast(obj)
	{
		let enu;
		if ((enu = obj.type.asClassType().getKeyType()) instanceof FuEnum) {
			this.write(" as unknown as ");
			this.write(enu.name);
		}
	}

	#writeVisibility(visibility)
	{
		switch (visibility) {
		case FuVisibility.PRIVATE:
		case FuVisibility.INTERNAL:
			break;
		case FuVisibility.PROTECTED:
			this.write("protected ");
			break;
		case FuVisibility.PUBLIC:
			this.write("public ");
			break;
		default:
			throw new Error();
		}
	}

	writeConst(konst)
	{
		this.writeNewLine();
		this.writeDoc(konst.documentation);
		this.#writeVisibility(konst.visibility);
		this.write("static readonly ");
		this.writeName(konst);
		this.write(": ");
		this.#writeType(konst.type, true);
		if (this.#genFullCode) {
			this.write(" = ");
			konst.value.accept(this, FuPriority.ARGUMENT);
		}
		this.writeCharLine(59);
	}

	writeField(field)
	{
		this.writeDoc(field.documentation);
		this.#writeVisibility(field.visibility);
		if (field.type.isFinal() ? !(field.type instanceof FuArrayStorageType) && field.value instanceof FuLiteralNull : field.value == null) {
			this.writeName(field);
			this.write("!: ");
			this.#writeType(field.type);
		}
		else {
			if (field.type.isFinal() && !field.isAssignableStorage())
				this.write("readonly ");
			this.writeTypeAndName(field);
			if (this.#genFullCode)
				this.writeVarInit(field);
		}
		this.writeCharLine(59);
	}

	writeMethod(method)
	{
		this.writeNewLine();
		this.writeMethodDoc(method);
		this.#writeVisibility(method.visibility);
		switch (method.callType) {
		case FuCallType.STATIC:
			this.write("static ");
			break;
		case FuCallType.VIRTUAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.OVERRIDE:
			break;
		case FuCallType.NORMAL:
			break;
		case FuCallType.SEALED:
			break;
		default:
			throw new Error();
		}
		this.writeName(method);
		this.writeChar(40);
		let i = 0;
		for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
			if (i > 0)
				this.write(", ");
			this.writeName(param);
			if (param.value != null && !this.#genFullCode)
				this.writeChar(63);
			this.write(": ");
			this.#writeType(param.type);
			if (param.value != null && this.#genFullCode)
				this.writeVarInit(param);
			i++;
		}
		this.write("): ");
		this.#writeType(method.type);
		if (this.#genFullCode)
			this.writeBody(method);
		else
			this.writeCharLine(59);
	}

	writeClass(klass, program)
	{
		if (!this.writeBaseClass(klass, program))
			return;
		this.startContainerType(klass);
		switch (klass.callType) {
		case FuCallType.NORMAL:
			break;
		case FuCallType.ABSTRACT:
			this.write("abstract ");
			break;
		case FuCallType.STATIC:
		case FuCallType.SEALED:
			break;
		default:
			throw new Error();
		}
		this.openJsClass(klass);
		if (this.needsConstructor(klass) || klass.callType == FuCallType.STATIC) {
			if (klass.constructor_ != null) {
				this.writeDoc(klass.constructor_.documentation);
				this.#writeVisibility(klass.constructor_.visibility);
			}
			else if (klass.callType == FuCallType.STATIC)
				this.write("private ");
			if (this.#genFullCode)
				this.writeConstructor(klass);
			else
				this.writeLine("constructor();");
		}
		this.writeMembers(klass, this.#genFullCode);
		this.closeBlock();
	}

	writeNamedType(name)
	{
		this.write(": ");
		this.write(name);
	}

	writeProgram(program, outputFile, namespace)
	{
		this.#system = program.system;
		this.createFile(null, outputFile);
		if (this.#genFullCode)
			this.writeTopLevelNatives(program);
		this.writeTypes(program);
		if (this.#genFullCode)
			this.writeLib(program);
		this.closeFile();
	}
}

export class GenPySwift extends GenBase
{

	writeDocPara(para, many)
	{
		if (many) {
			this.writeNewLine();
			this.startDocLine();
			this.writeNewLine();
			this.startDocLine();
		}
		for (const inline of para.children) {
			if (inline instanceof FuDocText) {
				const text = inline;
				this.write(text.text);
			}
			else if (inline instanceof FuDocCode) {
				const code = inline;
				this.writeChar(96);
				this.writeDocCode(code.text);
				this.writeChar(96);
			}
			else if (inline instanceof FuDocLine) {
				this.writeNewLine();
				this.startDocLine();
			}
			else
				throw new Error();
		}
	}

	writeDocList(list)
	{
		this.writeNewLine();
		for (const item of list.items) {
			this.write(this.getDocBullet());
			this.writeDocPara(item, false);
			this.writeNewLine();
		}
		this.startDocLine();
	}

	writeLocalName(symbol, parent)
	{
		let member;
		if ((member = symbol) instanceof FuMember) {
			if (member.isStatic())
				this.writeName(this.currentMethod.parent);
			else
				this.write("self");
			this.writeChar(46);
		}
		this.writeName(symbol);
	}

	visitAggregateInitializer(expr)
	{
		this.write("[ ");
		this.writeCoercedLiterals(expr.type.asClassType().getElementType(), expr.items);
		this.write(" ]");
	}

	visitPrefixExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			expr.inner.accept(this, parent);
			break;
		default:
			super.visitPrefixExpr(expr, parent);
			break;
		}
	}

	visitPostfixExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.INCREMENT:
		case FuToken.DECREMENT:
			expr.inner.accept(this, parent);
			break;
		default:
			super.visitPostfixExpr(expr, parent);
			break;
		}
	}

	static #isPtr(expr)
	{
		let klass;
		return (klass = expr.type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS && !(klass instanceof FuStorageType);
	}

	writeEqual(left, right, parent, not)
	{
		if (GenPySwift.#isPtr(left) || GenPySwift.#isPtr(right))
			this.writeEqualExpr(left, right, parent, this.getReferenceEqOp(not));
		else
			super.writeEqual(left, right, parent, not);
	}

	writeExpr(expr, parent)
	{
		expr.accept(this, parent);
	}

	writeElementCoerced(type, value)
	{
		this.writeCoerced(type, value, FuPriority.ARGUMENT);
	}

	writeListAppend(obj, args)
	{
		this.writePostfix(obj, ".append(");
		let elementType = obj.type.asClassType().getElementType();
		if (args.length == 0)
			this.writeNewStorage(elementType);
		else
			this.writeElementCoerced(elementType, args[0]);
		this.writeChar(41);
	}

	visitPreCall(call)
	{
		return false;
	}

	visitXcrement(expr, postfix, write)
	{
		let seen;
		if (expr instanceof FuVar) {
			const def = expr;
			return def.value != null && this.visitXcrement(def.value, postfix, write);
		}
		else if (expr instanceof FuAggregateInitializer || expr instanceof FuLiteral || expr instanceof FuLambdaExpr)
			return false;
		else if (expr instanceof FuInterpolatedString) {
			const interp = expr;
			seen = false;
			for (const part of interp.parts)
				if (this.visitXcrement(part.argument, postfix, write))
					seen = true;
			return seen;
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			return symbol.left != null && this.visitXcrement(symbol.left, postfix, write);
		}
		else if (expr instanceof FuUnaryExpr) {
			const unary = expr;
			if (unary.inner == null)
				return false;
			seen = this.visitXcrement(unary.inner, postfix, write);
			if ((unary.op == FuToken.INCREMENT || unary.op == FuToken.DECREMENT) && postfix == unary instanceof FuPostfixExpr) {
				if (write) {
					this.writeExpr(unary.inner, FuPriority.ASSIGN);
					this.writeLine(unary.op == FuToken.INCREMENT ? " += 1" : " -= 1");
				}
				seen = true;
			}
			return seen;
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			seen = this.visitXcrement(binary.left, postfix, write);
			if (binary.op == FuToken.IS)
				return seen;
			if (binary.op == FuToken.COND_AND || binary.op == FuToken.COND_OR)
				console.assert(!this.visitXcrement(binary.right, postfix, false));
			else
				if (this.visitXcrement(binary.right, postfix, write))
					seen = true;
			return seen;
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			seen = this.visitXcrement(select.cond, postfix, write);
			console.assert(!this.visitXcrement(select.onTrue, postfix, false));
			console.assert(!this.visitXcrement(select.onFalse, postfix, false));
			return seen;
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			seen = this.visitXcrement(call.method, postfix, write);
			for (const arg of call.arguments_)
				if (this.visitXcrement(arg, postfix, write))
					seen = true;
			if (!postfix)
				if (this.visitPreCall(call))
					seen = true;
			return seen;
		}
		else
			throw new Error();
	}

	visitExpr(statement)
	{
		this.visitXcrement(statement, false, true);
		let unary;
		if (!((unary = statement) instanceof FuUnaryExpr) || (unary.op != FuToken.INCREMENT && unary.op != FuToken.DECREMENT)) {
			this.writeExpr(statement, FuPriority.STATEMENT);
			this.writeNewLine();
			let def;
			if ((def = statement) instanceof FuVar)
				this.writeInitCode(def);
		}
		this.visitXcrement(statement, true, true);
		this.cleanupTemporaries();
	}

	endStatement()
	{
		this.writeNewLine();
	}

	writeChild(statement)
	{
		this.openChild();
		statement.acceptStatement(this);
		this.closeChild();
	}

	visitBlock(statement)
	{
		this.writeStatements(statement.statements);
	}

	#openCond(statement, cond, parent)
	{
		this.visitXcrement(cond, false, true);
		this.write(statement);
		this.writeExpr(cond, parent);
		this.openChild();
		return this.visitXcrement(cond, true, true);
	}

	writeContinueDoWhile(cond)
	{
		this.#openCond("if ", cond, FuPriority.ARGUMENT);
		this.writeLine("continue");
		this.closeChild();
		this.visitXcrement(cond, true, true);
		this.writeLine("break");
	}

	needCondXcrement(loop)
	{
		return loop.cond != null;
	}

	#endBody(loop)
	{
		let forLoop;
		if ((forLoop = loop) instanceof FuFor) {
			if (forLoop.isRange)
				return;
			this.visitOptionalStatement(forLoop.advance);
		}
		if (this.needCondXcrement(loop))
			this.visitXcrement(loop.cond, false, true);
	}

	visitContinue(statement)
	{
		let doWhile;
		if ((doWhile = statement.loop) instanceof FuDoWhile)
			this.writeContinueDoWhile(doWhile.cond);
		else {
			this.#endBody(statement.loop);
			this.writeLine("continue");
		}
	}

	#openWhileTrue()
	{
		this.write("while ");
		this.visitLiteralTrue();
		this.openChild();
	}

	visitDoWhile(statement)
	{
		this.#openWhileTrue();
		statement.body.acceptStatement(this);
		if (statement.body.completesNormally()) {
			this.#openCond(this.getIfNot(), statement.cond, FuPriority.PRIMARY);
			this.writeLine("break");
			this.closeChild();
			this.visitXcrement(statement.cond, true, true);
		}
		this.closeChild();
	}

	openWhile(loop)
	{
		this.#openCond("while ", loop.cond, FuPriority.ARGUMENT);
	}

	#closeWhile(loop)
	{
		loop.body.acceptStatement(this);
		if (loop.body.completesNormally())
			this.#endBody(loop);
		this.closeChild();
		if (this.needCondXcrement(loop)) {
			if (loop.hasBreak && this.visitXcrement(loop.cond, true, false)) {
				this.write("else");
				this.openChild();
				this.visitXcrement(loop.cond, true, true);
				this.closeChild();
			}
			else
				this.visitXcrement(loop.cond, true, true);
		}
	}

	visitFor(statement)
	{
		if (statement.isRange) {
			let indVar = statement.init;
			this.write("for ");
			if (statement.isIndVarUsed)
				this.writeName(indVar);
			else
				this.writeChar(95);
			this.write(" in ");
			let cond = statement.cond;
			this.writeForRange(indVar, cond, statement.rangeStep);
			this.writeChild(statement.body);
		}
		else {
			this.visitOptionalStatement(statement.init);
			if (statement.cond != null)
				this.openWhile(statement);
			else
				this.#openWhileTrue();
			this.#closeWhile(statement);
		}
	}

	visitIf(statement)
	{
		if (this.tryWriteIfTryParse(statement))
			return;
		let condPostXcrement = this.#openCond("if ", statement.cond, FuPriority.ARGUMENT);
		statement.onTrue.acceptStatement(this);
		this.closeChild();
		if (statement.onFalse == null && condPostXcrement && !statement.onTrue.completesNormally())
			this.visitXcrement(statement.cond, true, true);
		else if (statement.onFalse != null || condPostXcrement) {
			let childIf;
			if (!condPostXcrement && (childIf = statement.onFalse) instanceof FuIf && !this.visitXcrement(childIf.cond, false, false)) {
				this.writeElseIf();
				this.visitIf(childIf);
			}
			else {
				this.write("else");
				this.openChild();
				this.visitXcrement(statement.cond, true, true);
				this.visitOptionalStatement(statement.onFalse);
				this.closeChild();
			}
		}
	}

	visitReturn(statement)
	{
		if (statement.value == null)
			this.writeLine("return");
		else {
			this.visitXcrement(statement.value, false, true);
			this.writeTemporaries(statement.value);
			if (this.visitXcrement(statement.value, true, false)) {
				this.writeResultVar();
				this.write(" = ");
				this.writeCoercedExpr(this.currentMethod.type, statement.value);
				this.writeNewLine();
				this.visitXcrement(statement.value, true, true);
				this.writeLine("return result");
			}
			else {
				this.write("return ");
				this.writeCoercedExpr(this.currentMethod.type, statement.value);
				this.writeNewLine();
			}
			this.cleanupTemporaries();
		}
	}

	visitWhile(statement)
	{
		this.openWhile(statement);
		this.#closeWhile(statement);
	}
}

export class GenSwift extends GenPySwift
{
	#system;
	#throwException;
	#arrayRef;
	#stringCharAt;
	#stringIndexOf;
	#stringPad;
	#stringSubstring;
	#varsAtIndent = [];
	#varBytesAtIndent = [];

	getTargetName()
	{
		return "Swift";
	}

	startDocLine()
	{
		this.write("/// ");
	}

	writeDocCode(s)
	{
		this.write(s == "null" ? "nil" : s);
	}

	getDocBullet()
	{
		return "/// * ";
	}

	writeDoc(doc)
	{
		if (doc != null)
			this.writeContent(doc);
	}

	#writeCamelCaseNotKeyword(name)
	{
		switch (name) {
		case "this":
			this.write("self");
			break;
		case "As":
		case "Associatedtype":
		case "Await":
		case "Break":
		case "Case":
		case "Catch":
		case "Class":
		case "Continue":
		case "Default":
		case "Defer":
		case "Deinit":
		case "Do":
		case "Else":
		case "Enum":
		case "Extension":
		case "Fallthrough":
		case "False":
		case "Fileprivate":
		case "For":
		case "Foreach":
		case "Func":
		case "Guard":
		case "If":
		case "Import":
		case "In":
		case "Init":
		case "Inout":
		case "Int":
		case "Internal":
		case "Is":
		case "Let":
		case "Nil":
		case "Operator":
		case "Private":
		case "Protocol":
		case "Public":
		case "Repeat":
		case "Rethrows":
		case "Return":
		case "Self":
		case "Static":
		case "Struct":
		case "Switch":
		case "Subscript":
		case "Super":
		case "Throw":
		case "Throws":
		case "True":
		case "Try":
		case "Typealias":
		case "Var":
		case "Void":
		case "Where":
		case "While":
		case "as":
		case "associatedtype":
		case "await":
		case "catch":
		case "defer":
		case "deinit":
		case "extension":
		case "fallthrough":
		case "fileprivate":
		case "func":
		case "guard":
		case "import":
		case "init":
		case "inout":
		case "is":
		case "let":
		case "nil":
		case "operator":
		case "private":
		case "protocol":
		case "repeat":
		case "rethrows":
		case "self":
		case "struct":
		case "subscript":
		case "super":
		case "try":
		case "typealias":
		case "var":
		case "where":
			this.writeCamelCase(name);
			this.writeChar(95);
			break;
		default:
			this.writeCamelCase(name);
			break;
		}
	}

	writeName(symbol)
	{
		let konst;
		if (symbol instanceof FuContainerType)
			this.write(symbol.name);
		else if ((konst = symbol) instanceof FuConst && konst.inMethod != null) {
			this.writeCamelCase(konst.inMethod.name);
			this.writePascalCase(symbol.name);
			if (konst.inMethodIndex > 0)
				this.visitLiteralLong(BigInt(konst.inMethodIndex), FuPriority.PRIMARY);
		}
		else if (symbol instanceof FuVar || symbol instanceof FuMember)
			this.#writeCamelCaseNotKeyword(symbol.name);
		else
			throw new Error();
	}

	writeLocalName(symbol, parent)
	{
		let loop;
		if ((loop = symbol.parent) instanceof FuForeach) {
			let klass = loop.collection.type;
			if (klass.class.id == FuId.STRING_CLASS) {
				this.write("Int(");
				this.#writeCamelCaseNotKeyword(symbol.name);
				this.write(".value)");
				return;
			}
			let elementType = symbol == loop.first ? klass.getElementType() : klass.getValueType();
			if (elementType.id == FuId.INT_TYPE) {
				this.write("Int(");
				this.#writeCamelCaseNotKeyword(symbol.name);
				this.writeChar(41);
				return;
			}
		}
		super.writeLocalName(symbol, parent);
	}

	writeMemberOp(left, symbol)
	{
		if (left.type != null && left.type.nullable)
			this.writeChar(33);
		this.writeChar(46);
	}

	#openIndexing(collection)
	{
		collection.accept(this, FuPriority.PRIMARY);
		if (collection.type.nullable)
			this.writeChar(33);
		this.writeChar(91);
	}

	getTypeId(type, promote)
	{
		return type.id == FuId.INT_TYPE || (promote && type instanceof FuRangeType) ? FuId.N_INT_TYPE : type.id;
	}

	static #isArrayRef(array)
	{
		return array.id != FuId.MAIN_ARGS_TYPE && (array.ptrTaken || array.getElementType() instanceof FuStorageType);
	}

	#writeArrayRef(elementType)
	{
		this.#arrayRef = true;
		this.write("ArrayRef<");
		this.#writeType(elementType);
		this.writeChar(62);
	}

	#writeClassName(klass)
	{
		switch (klass.class.id) {
		case FuId.STRING_CLASS:
		case FuId.STRING_WRITER_CLASS:
			this.write("String");
			break;
		case FuId.ARRAY_PTR_CLASS:
			this.#writeArrayRef(klass.getElementType());
			break;
		case FuId.ARRAY_STORAGE_CLASS:
		case FuId.LIST_CLASS:
		case FuId.QUEUE_CLASS:
		case FuId.STACK_CLASS:
			this.writeChar(91);
			this.#writeType(klass.getElementType());
			this.writeChar(93);
			break;
		case FuId.EXCEPTION_CLASS:
			this.writeExceptionClass(klass.class);
			break;
		case FuId.HASH_SET_CLASS:
		case FuId.SORTED_SET_CLASS:
			this.write("Set<");
			this.#writeType(klass.getElementType());
			this.writeChar(62);
			break;
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
			this.writeChar(91);
			this.#writeType(klass.getKeyType());
			this.write(": ");
			this.#writeType(klass.getValueType());
			this.writeChar(93);
			break;
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.notSupported(klass, "OrderedDictionary");
			break;
		case FuId.JSON_ELEMENT_CLASS:
			this.write("Any");
			break;
		case FuId.LOCK_CLASS:
			this.include("Foundation");
			this.write("NSRecursiveLock");
			break;
		default:
			this.write(klass.class.name);
			break;
		}
	}

	#writeType(type)
	{
		if (type instanceof FuNumericType) {
			switch (type.id) {
			case FuId.S_BYTE_RANGE:
				this.write("Int8");
				break;
			case FuId.BYTE_RANGE:
				this.write("UInt8");
				break;
			case FuId.SHORT_RANGE:
				this.write("Int16");
				break;
			case FuId.U_SHORT_RANGE:
				this.write("UInt16");
				break;
			case FuId.INT_TYPE:
				this.write("Int32");
				break;
			case FuId.N_INT_TYPE:
				this.write("Int");
				break;
			case FuId.LONG_TYPE:
				this.write("Int64");
				break;
			case FuId.FLOAT_TYPE:
				this.write("Float");
				break;
			case FuId.DOUBLE_TYPE:
				this.write("Double");
				break;
			default:
				throw new Error();
			}
		}
		else if (type instanceof FuEnum)
			this.write(type.id == FuId.BOOL_TYPE ? "Bool" : type.name);
		else if (type instanceof FuArrayStorageType) {
			const arrayStg = type;
			if (GenSwift.#isArrayRef(arrayStg))
				this.#writeArrayRef(arrayStg.getElementType());
			else {
				this.writeChar(91);
				this.#writeType(arrayStg.getElementType());
				this.writeChar(93);
			}
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			this.#writeClassName(klass);
			if (klass.nullable)
				this.writeChar(63);
		}
		else
			throw new Error();
	}

	#writePromotedType(type)
	{
		if (type.id == FuId.INT_TYPE)
			this.write("Int");
		else
			this.#writeType(type);
	}

	writeTypeAndName(value)
	{
		this.writeName(value);
		if (!value.type.isFinal() || value.isAssignableStorage()) {
			this.write(": ");
			this.#writePromotedType(value.type);
		}
	}

	visitLiteralNull()
	{
		this.write("nil");
	}

	#writeUnwrapped(expr, parent, substringOk)
	{
		if (expr.type.nullable) {
			expr.accept(this, FuPriority.PRIMARY);
			this.writeChar(33);
		}
		else {
			let call;
			if (!substringOk && (call = expr) instanceof FuCallExpr && call.method.symbol.id == FuId.STRING_SUBSTRING)
				this.writeCall("String", expr);
			else
				expr.accept(this, parent);
		}
	}

	writePrintfPartFormat(part)
	{
		if (part.argument.type instanceof FuClassType)
			this.writeChar(64);
		else
			super.writePrintfPartFormat(part);
	}

	#writeSwiftInterpolatedStringArg(part, substringOk)
	{
		if (part.widthExpr != null && part.argument.type instanceof FuClassType) {
			this.include("Foundation");
			this.#stringPad = true;
			this.write("fuStringPad(");
			this.#writeUnwrapped(part.argument, FuPriority.ARGUMENT, substringOk);
			this.write(", ");
			part.widthExpr.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
		else
			this.#writeUnwrapped(part.argument, FuPriority.ARGUMENT, substringOk);
	}

	writeInterpolatedStringArg(part)
	{
		this.#writeSwiftInterpolatedStringArg(part, false);
	}

	#writeInterpolatedString(expr, newLine)
	{
		if (expr.parts.some(part => part.argument.type instanceof FuNumericType && (part.widthExpr != null || part.format != 32 || part.precision >= 0))) {
			this.include("Foundation");
			this.write("String(format: ");
			this.writePrintf(expr, newLine);
		}
		else {
			this.writeChar(34);
			for (const part of expr.parts) {
				this.write(part.prefix);
				this.write("\\(");
				this.#writeSwiftInterpolatedStringArg(part, true);
				this.writeChar(41);
			}
			this.write(expr.suffix);
			if (newLine)
				this.write("\\n");
			this.writeChar(34);
		}
	}

	visitInterpolatedString(expr, parent)
	{
		this.#writeInterpolatedString(expr, false);
	}

	static #isIntIndexing(expr)
	{
		if (expr.type.id != FuId.INT_TYPE)
			return false;
		let unary;
		if ((unary = expr) instanceof FuUnaryExpr && (unary.op == FuToken.INCREMENT || unary.op == FuToken.DECREMENT))
			expr = unary.inner;
		return expr.isIndexing();
	}

	writeCoercedInternal(type, expr, parent)
	{
		if ((type instanceof FuNumericType && !(expr instanceof FuLiteral) && this.getTypeId(type, false) != this.getTypeId(expr.type, expr instanceof FuBinaryExpr && !expr.isIndexing())) || GenSwift.#isIntIndexing(expr)) {
			this.#writePromotedType(type);
			this.writeChar(40);
			let call;
			if (type instanceof FuIntegerType && (call = expr) instanceof FuCallExpr && call.method.symbol.id == FuId.MATH_TRUNCATE)
				call.arguments_[0].accept(this, FuPriority.ARGUMENT);
			else
				expr.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
		else if (expr.type.id == FuId.MAIN_ARGS_TYPE)
			this.writeCall("ArrayRef<String>", expr);
		else if (!type.nullable)
			this.#writeUnwrapped(expr, parent, false);
		else
			expr.accept(this, parent);
	}

	writeStringLength(expr)
	{
		this.#writeUnwrapped(expr, FuPriority.PRIMARY, true);
		this.write(".count");
	}

	writeArrayLength(expr, parent)
	{
		this.writePostfix(expr, ".count");
	}

	writeCharAt(expr)
	{
		this.#stringCharAt = true;
		this.write("fuStringCharAt(");
		this.#writeUnwrapped(expr.left, FuPriority.ARGUMENT, false);
		this.write(", ");
		expr.right.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.include("Foundation");
			this.write("stderr");
			break;
		case FuId.CONSOLE_OUT:
			this.include("Foundation");
			this.write("stdout");
			break;
		case FuId.MATH_NA_N:
			this.write("Float.nan");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.write("-Float.infinity");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.write("Float.infinity");
			break;
		default:
			super.visitSymbolReference(expr, parent);
			break;
		}
	}

	getReferenceEqOp(not)
	{
		return not ? " !== " : " === ";
	}

	#writeStringContains(obj, name, args)
	{
		this.#writeUnwrapped(obj, FuPriority.PRIMARY, true);
		this.writeChar(46);
		this.write(name);
		this.writeChar(40);
		this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
		this.writeChar(41);
	}

	#writeRange(startIndex, length)
	{
		this.writeCoerced(this.#system.intType, startIndex, FuPriority.SHIFT);
		this.write("..<");
		this.writeAdd(startIndex, length);
	}

	writeElementCoerced(type, value)
	{
		if (type.id != FuId.INT_TYPE)
			this.writeCoerced(type, value, FuPriority.ARGUMENT);
		else if (GenSwift.#isIntIndexing(value))
			value.accept(this, FuPriority.ARGUMENT);
		else
			this.writeCall("Int32", value);
	}

	#writeToTextWriter(obj)
	{
		this.write("to: &");
		obj.accept(this, FuPriority.PRIMARY);
		this.writeChar(41);
	}

	#writeUnicodeScalar(expr)
	{
		this.writeCall("Unicode.Scalar", expr);
		if (expr.type.id != FuId.BYTE_RANGE)
			this.writeChar(33);
	}

	#addVar(name)
	{
		let vars = this.#varsAtIndent[this.indent];
		if (vars.has(name))
			return false;
		vars.add(name);
		return true;
	}

	#writeNewRegex(args, argIndex)
	{
		let pattern = args[argIndex];
		let literal;
		if ((literal = pattern) instanceof FuLiteralString) {
			this.writeChar(35);
			this.writeRegexLiteral(literal.value);
			this.writeChar(35);
		}
		else {
			this.write("try Regex(");
			this.#writeUnwrapped(pattern, FuPriority.ARGUMENT, false);
			this.writeChar(41);
		}
		this.writeRegexOptions(args, "", "", "", ".ignoresCase()", ".anchorsMatchLineEndings()", ".dotMatchesNewlines()");
	}

	#writeJsonElementIs(obj, name, parent)
	{
		if (parent > FuPriority.EQUALITY)
			this.writeChar(40);
		obj.accept(this, FuPriority.EQUALITY);
		this.write(" is ");
		this.write(name);
		if (parent > FuPriority.EQUALITY)
			this.writeChar(41);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.LIST_SORT_ALL:
			if (obj == null) {
				if (method.isStatic()) {
					this.writeName(this.currentMethod.parent);
					this.writeChar(46);
				}
			}
			else if (GenSwift.isReferenceTo(obj, FuId.BASE_PTR))
				this.write("super.");
			else {
				obj.accept(this, FuPriority.PRIMARY);
				this.writeMemberOp(obj, null);
			}
			this.writeName(method);
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.CLASS_TO_STRING:
			obj.accept(this, FuPriority.PRIMARY);
			this.writeMemberOp(obj, null);
			this.write("description");
			break;
		case FuId.ENUM_FROM_INT:
			this.write(type.name);
			this.write("(rawValue: ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.ENUM_HAS_FLAG:
			this.writeMethodCall(obj, "contains", args[0]);
			break;
		case FuId.ENUM_TO_INT:
			this.writePostfix(obj, ".rawValue");
			break;
		case FuId.STRING_CONTAINS:
			this.#writeStringContains(obj, "contains", args);
			break;
		case FuId.STRING_ENDS_WITH:
			this.#writeStringContains(obj, "hasSuffix", args);
			break;
		case FuId.STRING_INDEX_OF:
			this.include("Foundation");
			this.#stringIndexOf = true;
			this.write("fuStringIndexOf(");
			this.#writeUnwrapped(obj, FuPriority.ARGUMENT, true);
			this.write(", ");
			this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
			if (args.length == 2) {
				this.write(", ");
				args[1].accept(this, FuPriority.ARGUMENT);
			}
			this.writeChar(41);
			break;
		case FuId.STRING_LAST_INDEX_OF:
			this.include("Foundation");
			this.#stringIndexOf = true;
			this.write("fuStringIndexOf(");
			this.#writeUnwrapped(obj, FuPriority.ARGUMENT, true);
			this.write(", ");
			this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
			this.write(", 0, [.literal, .backwards])");
			break;
		case FuId.STRING_REPLACE:
			this.#writeUnwrapped(obj, FuPriority.PRIMARY, true);
			this.write(".replacingOccurrences(of: ");
			this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
			this.write(", with: ");
			this.#writeUnwrapped(args[1], FuPriority.ARGUMENT, true);
			this.writeChar(41);
			break;
		case FuId.STRING_STARTS_WITH:
			this.#writeStringContains(obj, "hasPrefix", args);
			break;
		case FuId.STRING_SUBSTRING:
			if (args[0].isLiteralZero())
				this.#writeUnwrapped(obj, FuPriority.PRIMARY, true);
			else {
				this.#stringSubstring = true;
				this.write("fuStringSubstring(");
				this.#writeUnwrapped(obj, FuPriority.ARGUMENT, false);
				this.write(", ");
				this.writeCoerced(this.#system.intType, args[0], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			if (args.length == 2) {
				this.write(".prefix(");
				this.writeCoerced(this.#system.intType, args[1], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			break;
		case FuId.STRING_TO_LOWER:
			this.writePostfix(obj, ".lowercased()");
			break;
		case FuId.STRING_TO_UPPER:
			this.writePostfix(obj, ".uppercased()");
			break;
		case FuId.ARRAY_CONTAINS:
		case FuId.LIST_CONTAINS:
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
			this.writePostfix(obj, ".contains(");
			this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			this.#openIndexing(args[1]);
			this.#writeRange(args[2], args[3]);
			this.write("] = ");
			this.#openIndexing(obj);
			this.#writeRange(args[0], args[3]);
			this.writeChar(93);
			break;
		case FuId.ARRAY_FILL_ALL:
			obj.accept(this, FuPriority.ASSIGN);
			let array;
			if ((array = obj.type) instanceof FuArrayStorageType && !GenSwift.#isArrayRef(array)) {
				this.write(" = [");
				this.#writeType(array.getElementType());
				this.write("](repeating: ");
				this.writeElementCoerced(array.getElementType(), args[0]);
				this.write(", count: ");
				this.visitLiteralLong(BigInt(array.length), FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				this.write(".fill(");
				this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
				this.writeChar(41);
			}
			break;
		case FuId.ARRAY_FILL_PART:
			let array2;
			if ((array2 = obj.type) instanceof FuArrayStorageType && !GenSwift.#isArrayRef(array2)) {
				this.#openIndexing(obj);
				this.#writeRange(args[1], args[2]);
				this.write("] = ArraySlice(repeating: ");
				this.writeElementCoerced(array2.getElementType(), args[0]);
				this.write(", count: ");
				this.writeCoerced(this.#system.intType, args[2], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				obj.accept(this, FuPriority.PRIMARY);
				this.writeMemberOp(obj, null);
				this.write("fill(");
				this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
				this.write(", ");
				this.writeCoerced(this.#system.intType, args[1], FuPriority.ARGUMENT);
				this.write(", ");
				this.writeCoerced(this.#system.intType, args[2], FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			break;
		case FuId.ARRAY_SORT_ALL:
			this.writePostfix(obj, "[0..<");
			let array3 = obj.type;
			this.visitLiteralLong(BigInt(array3.length), FuPriority.PRIMARY);
			this.write("].sort()");
			break;
		case FuId.ARRAY_SORT_PART:
		case FuId.LIST_SORT_PART:
			this.#openIndexing(obj);
			this.#writeRange(args[0], args[1]);
			this.write("].sort()");
			break;
		case FuId.LIST_ADD:
		case FuId.QUEUE_ENQUEUE:
		case FuId.STACK_PUSH:
			this.writeListAppend(obj, args);
			break;
		case FuId.LIST_ADD_RANGE:
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" += ");
			args[0].accept(this, FuPriority.ARGUMENT);
			break;
		case FuId.LIST_ALL:
			this.writePostfix(obj, ".allSatisfy ");
			args[0].accept(this, FuPriority.ARGUMENT);
			break;
		case FuId.LIST_ANY:
			this.writePostfix(obj, ".contains ");
			args[0].accept(this, FuPriority.ARGUMENT);
			break;
		case FuId.LIST_CLEAR:
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_CLEAR:
		case FuId.HASH_SET_CLEAR:
		case FuId.SORTED_SET_CLEAR:
		case FuId.DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
			this.writePostfix(obj, ".removeAll()");
			break;
		case FuId.LIST_INDEX_OF:
			if (parent > FuPriority.REL)
				this.writeChar(40);
			this.writePostfix(obj, ".firstIndex(of: ");
			this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
			this.write(") ?? -1");
			if (parent > FuPriority.REL)
				this.writeChar(41);
			break;
		case FuId.LIST_INSERT:
			this.writePostfix(obj, ".insert(");
			let elementType = obj.type.asClassType().getElementType();
			if (args.length == 1)
				this.writeNewStorage(elementType);
			else
				this.writeElementCoerced(elementType, args[1]);
			this.write(", at: ");
			this.writeCoerced(this.#system.intType, args[0], FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.LIST_LAST:
		case FuId.STACK_PEEK:
			this.writePostfix(obj, ".last!");
			break;
		case FuId.LIST_REMOVE_AT:
			this.writePostfix(obj, ".remove(at: ");
			this.writeCoerced(this.#system.intType, args[0], FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.writePostfix(obj, ".removeSubrange(");
			this.#writeRange(args[0], args[1]);
			this.writeChar(41);
			break;
		case FuId.QUEUE_DEQUEUE:
			this.writePostfix(obj, ".removeFirst()");
			break;
		case FuId.QUEUE_PEEK:
			this.writePostfix(obj, ".first!");
			break;
		case FuId.STACK_POP:
			this.writePostfix(obj, ".removeLast()");
			break;
		case FuId.HASH_SET_ADD:
		case FuId.SORTED_SET_ADD:
			this.writePostfix(obj, ".insert(");
			this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_REMOVE:
			this.writePostfix(obj, ".remove(");
			this.writeElementCoerced(obj.type.asClassType().getElementType(), args[0]);
			this.writeChar(41);
			break;
		case FuId.DICTIONARY_ADD:
			this.writeDictionaryAdd(obj, args);
			break;
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
			if (parent > FuPriority.AND)
				this.writeChar(40);
			this.writeIndexing(obj, args[0]);
			this.write(" != nil");
			if (parent > FuPriority.AND)
				this.writeChar(41);
			break;
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_REMOVE:
			this.writePostfix(obj, ".removeValue(forKey: ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_FLUSH:
			this.writeCall("fflush", obj);
			break;
		case FuId.TEXT_WRITER_WRITE:
			if (GenSwift.isConsoleStream(obj)) {
				this.write("fputs(");
				if (args[0].type instanceof FuStringType)
					this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
				else
					this.writeCall("String", args[0]);
				this.write(", ");
				obj.accept(this, FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				if (args[0].type instanceof FuStringType) {
					args[0].accept(this, FuPriority.PRIMARY);
					this.writeMemberOp(obj, null);
					this.write("write(");
				}
				else {
					this.write("print(");
					this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
					this.write(", terminator: \"\", ");
				}
				this.#writeToTextWriter(obj);
			}
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			if (GenSwift.isConsoleStream(obj)) {
				this.write("fputs(String(");
				this.#writeUnicodeScalar(args[0]);
				this.write("), ");
				obj.accept(this, FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				this.#writeUnicodeScalar(args[0]);
				this.write(".write(");
				this.#writeToTextWriter(obj);
			}
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			if (GenSwift.isConsoleStream(obj)) {
				if (args.length == 0)
					this.write("putc(10");
				else {
					this.write("fputs(");
					let literal;
					if ((literal = args[0]) instanceof FuLiteralString) {
						this.writeChar(34);
						this.write(literal.value);
						this.write("\\n\"");
					}
					else {
						let interpolated;
						if ((interpolated = args[0]) instanceof FuInterpolatedString)
							this.#writeInterpolatedString(interpolated, true);
						else {
							this.write("\"\\(");
							this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
							this.write(")\\n\"");
						}
					}
				}
				this.write(", ");
				obj.accept(this, FuPriority.ARGUMENT);
				this.writeChar(41);
			}
			else {
				if (args.length == 0)
					this.write("\"\\n\".write(");
				else {
					this.write("print(");
					this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
					this.write(", ");
				}
				this.#writeToTextWriter(obj);
			}
			break;
		case FuId.CONSOLE_READ_LINE:
			this.write("readLine()!");
			break;
		case FuId.CONSOLE_WRITE:
			this.write("print(");
			this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
			this.write(", terminator: \"\")");
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.write("print(");
			if (args.length == 1)
				this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, true);
			this.writeChar(41);
			break;
		case FuId.STRING_WRITER_CLEAR:
			obj.accept(this, FuPriority.ASSIGN);
			this.write(" = \"\"");
			break;
		case FuId.STRING_WRITER_TO_STRING:
			obj.accept(this, parent);
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
			this.write("Float(bitPattern: UInt32(bitPattern: ");
			if (GenSwift.#isIntIndexing(args[0]))
				args[0].accept(this, FuPriority.ARGUMENT);
			else
				this.writeCall("Int32", args[0]);
			this.write("))");
			break;
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
			this.write("Double(bitPattern: UInt64(bitPattern: ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("))");
			break;
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
			this.write("Int(Int32(bitPattern: (");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(").bitPattern))");
			break;
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.write("Int64(bitPattern: (");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(").bitPattern)");
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.write("Data(");
			this.#openIndexing(args[0]);
			this.#writeRange(args[1], args[2]);
			this.write("]).base64EncodedString()");
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
			this.write(".utf8.count");
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.#arrayRef = true;
			this.write("ArrayRef<UInt8>([UInt8](");
			this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
			this.write(".utf8))");
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			if (this.#addVar("fubytes"))
				this.write(this.#varBytesAtIndent[this.indent] ? "var " : "let ");
			this.write("fubytes = [UInt8](");
			this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
			this.writeLine(".utf8)");
			this.#openIndexing(args[1]);
			this.writeCoerced(this.#system.intType, args[2], FuPriority.SHIFT);
			if (args[2].isLiteralZero())
				this.write("..<");
			else {
				this.write(" ..< ");
				this.writeCoerced(this.#system.intType, args[2], FuPriority.ADD);
				this.write(" + ");
			}
			this.writeLine("fubytes.count] = fubytes[...]");
			break;
		case FuId.U_T_F8_GET_STRING:
			this.write("String(decoding: ");
			this.#openIndexing(args[0]);
			this.#writeRange(args[1], args[2]);
			this.write("], as: UTF8.self)");
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.include("Foundation");
			this.write("ProcessInfo.processInfo.environment[");
			this.#writeUnwrapped(args[0], FuPriority.ARGUMENT, false);
			this.writeChar(93);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.include("Foundation");
			this.write("Int64(Date.now.timeIntervalSince1970 * 1000)");
			break;
		case FuId.REGEX_COMPILE:
			this.#writeNewRegex(args, 0);
			break;
		case FuId.REGEX_IS_MATCH_STR:
			this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
			this.write(".contains(");
			this.#writeNewRegex(args, 1);
			this.writeChar(41);
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			this.#writeUnwrapped(args[0], FuPriority.PRIMARY, true);
			this.writeCall(".contains", obj);
			break;
		case FuId.JSON_ELEMENT_PARSE:
			this.include("Foundation");
			this.write("try! JSONSerialization.jsonObject(with: ");
			this.writePostfix(args[0], ".data(using: .utf8)!, options: .fragmentsAllowed)");
			break;
		case FuId.JSON_ELEMENT_IS_OBJECT:
			this.#writeJsonElementIs(obj, "[String: Any]", parent);
			break;
		case FuId.JSON_ELEMENT_IS_ARRAY:
			this.#writeJsonElementIs(obj, "[Any]", parent);
			break;
		case FuId.JSON_ELEMENT_IS_STRING:
			this.#writeJsonElementIs(obj, "String", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NUMBER:
			this.#writeJsonElementIs(obj, "Double", parent);
			break;
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
			this.#writeJsonElementIs(obj, "Bool", parent);
			break;
		case FuId.JSON_ELEMENT_IS_NULL:
			this.#writeJsonElementIs(obj, "NSNull", parent);
			break;
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			obj.accept(this, FuPriority.EQUALITY);
			this.write(" as! ");
			this.#writeType(type);
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_LOG2:
			this.include("Foundation");
			this.writeCamelCase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_ABS:
		case FuId.MATH_MAX:
		case FuId.MATH_MIN:
			this.writeCamelCase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_CEILING:
			this.include("Foundation");
			this.writeCall("ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
			this.write("min(max(");
			this.writeClampAsMinMax(args);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.include("Foundation");
			this.writeCall("fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_IS_FINITE:
			this.writePostfix(args[0], ".isFinite");
			break;
		case FuId.MATH_IS_INFINITY:
			this.writePostfix(args[0], ".isInfinite");
			break;
		case FuId.MATH_IS_NA_N:
			this.writePostfix(args[0], ".isNaN");
			break;
		case FuId.MATH_ROUND:
			this.writePostfix(args[0], ".rounded()");
			break;
		case FuId.MATH_SQRT:
			if (args[0].type instanceof FuIntegerType)
				this.writeCall("Float", args[0]);
			else
				args[0].accept(this, FuPriority.PRIMARY);
			this.write(".squareRoot()");
			break;
		case FuId.MATH_TRUNCATE:
			this.include("Foundation");
			this.writeCall("trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeNewArrayStorage(array)
	{
		if (GenSwift.#isArrayRef(array))
			super.writeNewArrayStorage(array);
		else {
			this.writeChar(91);
			this.#writeType(array.getElementType());
			this.write("](repeating: ");
			this.#writeDefaultValue(array.getElementType());
			this.write(", count: ");
			this.visitLiteralLong(BigInt(array.length), FuPriority.ARGUMENT);
			this.writeChar(41);
		}
	}

	writeNew(klass, parent)
	{
		this.#writeClassName(klass);
		this.write("()");
	}

	#writeDefaultValue(type)
	{
		if (type instanceof FuNumericType)
			this.writeChar(48);
		else if (type instanceof FuEnum) {
			const enu = type;
			if (enu.id == FuId.BOOL_TYPE)
				this.write("false");
			else {
				this.writeName(enu);
				this.writeChar(46);
				this.writeName(enu.getFirstValue());
			}
		}
		else if (type instanceof FuStringType && !type.nullable)
			this.write("\"\"");
		else if (type instanceof FuArrayStorageType) {
			const array = type;
			this.writeNewArrayStorage(array);
		}
		else
			this.write("nil");
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.#writeArrayRef(elementType);
		this.writeChar(40);
		if (elementType instanceof FuArrayStorageType) {
			this.write("factory: { ");
			this.writeNewStorage(elementType);
			this.write(" }");
		}
		else if (elementType instanceof FuStorageType) {
			const klass = elementType;
			this.write("factory: ");
			this.writeName(klass.class);
			this.write(".init");
		}
		else {
			this.write("repeating: ");
			this.#writeDefaultValue(elementType);
		}
		this.write(", count: ");
		lengthExpr.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	visitPrefixExpr(expr, parent)
	{
		if (expr.op == FuToken.TILDE && expr.type instanceof FuEnumFlags) {
			this.write(expr.type.name);
			this.write("(rawValue: ~");
			this.writePostfix(expr.inner, ".rawValue)");
		}
		else
			super.visitPrefixExpr(expr, parent);
	}

	writeIndexingExpr(expr, parent)
	{
		this.#openIndexing(expr.left);
		let klass = expr.left.type;
		let indexType;
		switch (klass.class.id) {
		case FuId.ARRAY_PTR_CLASS:
		case FuId.ARRAY_STORAGE_CLASS:
		case FuId.LIST_CLASS:
			indexType = this.#system.intType;
			break;
		default:
			indexType = klass.getKeyType();
			break;
		}
		this.writeCoerced(indexType, expr.right, FuPriority.ARGUMENT);
		this.writeChar(93);
		let dict;
		if (parent != FuPriority.ASSIGN && (dict = expr.left.type) instanceof FuClassType && dict.class.typeParameterCount == 2)
			this.writeChar(33);
	}

	writeBinaryOperand(expr, parent, binary)
	{
		if (expr.type.id != FuId.BOOL_TYPE) {
			if (binary.op == FuToken.PLUS && binary.type.id == FuId.STRING_STORAGE_TYPE) {
				this.#writeUnwrapped(expr, parent, true);
				return;
			}
			if (binary.op == FuToken.PLUS || binary.op == FuToken.MINUS || binary.op == FuToken.ASTERISK || binary.op == FuToken.SLASH || binary.op == FuToken.MOD || binary.op == FuToken.AND || binary.op == FuToken.OR || binary.op == FuToken.XOR || (binary.op == FuToken.SHIFT_LEFT && expr == binary.left) || (binary.op == FuToken.SHIFT_RIGHT && expr == binary.left)) {
				if (!(expr instanceof FuLiteral)) {
					let type = this.#system.promoteNumericTypes(binary.left.type, binary.right.type);
					if (type != expr.type || GenSwift.#isIntIndexing(expr)) {
						this.writeCoerced(type, expr, parent);
						return;
					}
				}
			}
			else if (binary.op == FuToken.EQUAL || binary.op == FuToken.NOT_EQUAL || binary.op == FuToken.LESS || binary.op == FuToken.LESS_OR_EQUAL || binary.op == FuToken.GREATER || binary.op == FuToken.GREATER_OR_EQUAL) {
				let typeComp = this.#system.promoteFloatingTypes(binary.left.type, binary.right.type);
				if (typeComp != null && typeComp != expr.type) {
					this.writeCoerced(typeComp, expr, parent);
					return;
				}
			}
		}
		expr.accept(this, parent);
	}

	#writeEnumFlagsAnd(left, method, notMethod, right)
	{
		let negation;
		if ((negation = right) instanceof FuPrefixExpr && negation.op == FuToken.TILDE)
			this.writeMethodCall(left, notMethod, negation.inner);
		else
			this.writeMethodCall(left, method, right);
	}

	#writeAssignNested(expr)
	{
		let rightBinary;
		if ((rightBinary = expr.right) instanceof FuBinaryExpr && rightBinary.hasSideEffect()) {
			this.visitBinaryExpr(rightBinary, FuPriority.STATEMENT);
			this.writeNewLine();
			return rightBinary.left;
		}
		return expr.right;
	}

	#writeSwiftAssign(expr, right)
	{
		expr.left.accept(this, FuPriority.ASSIGN);
		this.writeChar(32);
		this.write(expr.getOpString());
		this.writeChar(32);
		if (GenSwift.#isIntIndexing(expr.left)) {
			if (GenSwift.#isIntIndexing(right))
				right.accept(this, FuPriority.ARGUMENT);
			else
				this.writeCall("Int32", right);
		}
		else {
			let leftBinary;
			let dict;
			if (right instanceof FuLiteralNull && (leftBinary = expr.left) instanceof FuBinaryExpr && leftBinary.op == FuToken.LEFT_BRACKET && (dict = leftBinary.left.type) instanceof FuClassType && dict.class.typeParameterCount == 2) {
				this.#writeType(dict.getValueType());
				this.write(".none");
			}
			else
				this.writeCoerced(expr.type, right, FuPriority.ARGUMENT);
		}
	}

	visitBinaryExpr(expr, parent)
	{
		let right;
		switch (expr.op) {
		case FuToken.SHIFT_LEFT:
			this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.PRIMARY, " << ", FuPriority.PRIMARY);
			break;
		case FuToken.SHIFT_RIGHT:
			this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.PRIMARY, " >> ", FuPriority.PRIMARY);
			break;
		case FuToken.AND:
			if (expr.type.id == FuId.BOOL_TYPE)
				this.writeCall("{ a, b in a && b }", expr.left, expr.right);
			else if (expr.type instanceof FuEnumFlags)
				this.#writeEnumFlagsAnd(expr.left, "intersection", "subtracting", expr.right);
			else
				this.writeBinaryExpr(expr, parent > FuPriority.MUL, FuPriority.MUL, " & ", FuPriority.PRIMARY);
			break;
		case FuToken.OR:
			if (expr.type.id == FuId.BOOL_TYPE)
				this.writeCall("{ a, b in a || b }", expr.left, expr.right);
			else if (expr.type instanceof FuEnumFlags)
				this.writeMethodCall(expr.left, "union", expr.right);
			else
				this.writeBinaryExpr(expr, parent > FuPriority.ADD, FuPriority.ADD, " | ", FuPriority.MUL);
			break;
		case FuToken.XOR:
			if (expr.type.id == FuId.BOOL_TYPE)
				this.writeEqual(expr.left, expr.right, parent, true);
			else if (expr.type instanceof FuEnumFlags)
				this.writeMethodCall(expr.left, "symmetricDifference", expr.right);
			else
				this.writeBinaryExpr(expr, parent > FuPriority.ADD, FuPriority.ADD, " ^ ", FuPriority.MUL);
			break;
		case FuToken.ASSIGN:
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			this.#writeSwiftAssign(expr, this.#writeAssignNested(expr));
			break;
		case FuToken.AND_ASSIGN:
			right = this.#writeAssignNested(expr);
			if (expr.type.id == FuId.BOOL_TYPE) {
				this.write("if ");
				let negation;
				if ((negation = right) instanceof FuPrefixExpr && negation.op == FuToken.EXCLAMATION_MARK) {
					negation.inner.accept(this, FuPriority.ARGUMENT);
				}
				else {
					this.writeChar(33);
					right.accept(this, FuPriority.PRIMARY);
				}
				this.openChild();
				expr.left.accept(this, FuPriority.ASSIGN);
				this.writeLine(" = false");
				this.indent--;
				this.writeChar(125);
			}
			else if (expr.type instanceof FuEnumFlags)
				this.#writeEnumFlagsAnd(expr.left, "formIntersection", "subtract", right);
			else
				this.#writeSwiftAssign(expr, right);
			break;
		case FuToken.OR_ASSIGN:
			right = this.#writeAssignNested(expr);
			if (expr.type.id == FuId.BOOL_TYPE) {
				this.write("if ");
				right.accept(this, FuPriority.ARGUMENT);
				this.openChild();
				expr.left.accept(this, FuPriority.ASSIGN);
				this.writeLine(" = true");
				this.indent--;
				this.writeChar(125);
			}
			else if (expr.type instanceof FuEnumFlags)
				this.writeMethodCall(expr.left, "formUnion", right);
			else
				this.#writeSwiftAssign(expr, right);
			break;
		case FuToken.XOR_ASSIGN:
			right = this.#writeAssignNested(expr);
			if (expr.type.id == FuId.BOOL_TYPE) {
				expr.left.accept(this, FuPriority.ASSIGN);
				this.write(" = ");
				expr.left.accept(this, FuPriority.EQUALITY);
				this.write(" != ");
				expr.right.accept(this, FuPriority.EQUALITY);
			}
			else if (expr.type instanceof FuEnumFlags)
				this.writeMethodCall(expr.left, "formSymmetricDifference", right);
			else
				this.#writeSwiftAssign(expr, right);
			break;
		default:
			super.visitBinaryExpr(expr, parent);
			break;
		}
	}

	writeResource(name, length)
	{
		this.write("FuResource.");
		this.writeResourceName(name);
	}

	static #throws(expr)
	{
		if (expr instanceof FuVar || expr instanceof FuLiteral || expr instanceof FuLambdaExpr)
			return false;
		else if (expr instanceof FuAggregateInitializer) {
			const init = expr;
			return init.items.some(field => GenSwift.#throws(field));
		}
		else if (expr instanceof FuInterpolatedString) {
			const interp = expr;
			return interp.parts.some(part => GenSwift.#throws(part.argument));
		}
		else if (expr instanceof FuSymbolReference) {
			const symbol = expr;
			return symbol.left != null && GenSwift.#throws(symbol.left);
		}
		else if (expr instanceof FuUnaryExpr) {
			const unary = expr;
			return unary.inner != null && GenSwift.#throws(unary.inner);
		}
		else if (expr instanceof FuBinaryExpr) {
			const binary = expr;
			return GenSwift.#throws(binary.left) || GenSwift.#throws(binary.right);
		}
		else if (expr instanceof FuSelectExpr) {
			const select = expr;
			return GenSwift.#throws(select.cond) || GenSwift.#throws(select.onTrue) || GenSwift.#throws(select.onFalse);
		}
		else if (expr instanceof FuCallExpr) {
			const call = expr;
			let method = call.method.symbol;
			return method.throws.length > 0 || (call.method.left != null && GenSwift.#throws(call.method.left)) || call.arguments_.some(arg => GenSwift.#throws(arg));
		}
		else
			throw new Error();
	}

	writeExpr(expr, parent)
	{
		if (GenSwift.#throws(expr))
			this.write("try ");
		super.writeExpr(expr, parent);
	}

	writeCoercedExpr(type, expr)
	{
		if (GenSwift.#throws(expr))
			this.write("try ");
		super.writeCoercedExpr(type, expr);
	}

	startTemporaryVar(type)
	{
		this.write("var ");
	}

	writeTryParseStatement(call, onParsed, onFailure)
	{
		this.write("if let fuparsed = ");
		this.#writePromotedType(call.method.left.type);
		this.writeChar(40);
		this.#writeUnwrapped(call.arguments_[0], FuPriority.ARGUMENT, true);
		if (call.arguments_.length == 2) {
			this.write(", radix: ");
			call.arguments_[1].accept(this, FuPriority.ARGUMENT);
		}
		this.write(") ");
		this.openBlock();
		call.method.left.accept(this, FuPriority.ASSIGN);
		this.writeLine(" = fuparsed");
		this.endTryParse(call, onParsed, "else ", onFailure);
	}

	visitExpr(statement)
	{
		this.writeTemporaries(statement);
		if (statement instanceof FuCallExpr && statement.type.id != FuId.VOID_TYPE) {
			if (this.tryWriteTryParse(statement, null, null))
				return;
			this.write("_ = ");
		}
		super.visitExpr(statement);
	}

	#initVarsAtIndent()
	{
		while (this.#varsAtIndent.length <= this.indent) {
			this.#varsAtIndent.push(new Set());
			this.#varBytesAtIndent.push(false);
		}
		this.#varsAtIndent[this.indent].clear();
		this.#varBytesAtIndent[this.indent] = false;
	}

	openChild()
	{
		this.writeChar(32);
		this.openBlock();
		this.#initVarsAtIndent();
	}

	closeChild()
	{
		this.closeBlock();
	}

	writeVar(def)
	{
		if (def instanceof FuField || this.#addVar(def.name)) {
			let array;
			let stg;
			let local;
			this.write(((array = def.type) instanceof FuArrayStorageType ? GenSwift.#isArrayRef(array) : (stg = def.type) instanceof FuStorageType ? stg.class.typeParameterCount == 0 && !def.isAssignableStorage() && stg.class.id != FuId.STRING_WRITER_CLASS : (local = def) instanceof FuVar && !local.isAssigned) ? "let " : "var ");
			super.writeVar(def);
		}
		else {
			this.writeName(def);
			this.writeVarInit(def);
		}
	}

	static #needsVarBytes(statements)
	{
		let count = 0;
		for (const statement of statements) {
			let call;
			if ((call = statement) instanceof FuCallExpr && call.method.symbol.id == FuId.U_T_F8_GET_BYTES_COPY) {
				if (++count == 2)
					return true;
			}
		}
		return false;
	}

	writeStatements(statements)
	{
		this.#varBytesAtIndent[this.indent] = GenSwift.#needsVarBytes(statements);
		super.writeStatements(statements);
	}

	visitLambdaExpr(expr)
	{
		this.write("{ ");
		this.writeName(expr.first);
		this.write(" in ");
		expr.body.accept(this, FuPriority.STATEMENT);
		this.write(" }");
	}

	writeAssertCast(expr)
	{
		this.write("let ");
		let def = expr.right;
		this.#writeCamelCaseNotKeyword(def.name);
		this.write(" = ");
		expr.left.accept(this, FuPriority.EQUALITY);
		this.write(" as! ");
		this.writeLine(def.type.name);
	}

	writeAssert(statement)
	{
		this.write("assert(");
		this.writeExpr(statement.cond, FuPriority.ARGUMENT);
		if (statement.message != null) {
			this.write(", ");
			this.writeExpr(statement.message, FuPriority.ARGUMENT);
		}
		this.writeCharLine(41);
	}

	visitBreak(statement)
	{
		this.writeLine("break");
	}

	needCondXcrement(loop)
	{
		return loop.cond != null && (!loop.hasBreak || !this.visitXcrement(loop.cond, true, false));
	}

	getIfNot()
	{
		return "if !";
	}

	writeContinueDoWhile(cond)
	{
		this.visitXcrement(cond, false, true);
		this.writeLine("continue");
	}

	visitDoWhile(statement)
	{
		if (this.visitXcrement(statement.cond, true, false))
			super.visitDoWhile(statement);
		else {
			this.write("repeat");
			this.openChild();
			statement.body.acceptStatement(this);
			if (statement.body.completesNormally())
				this.visitXcrement(statement.cond, false, true);
			this.closeChild();
			this.write("while ");
			this.writeExpr(statement.cond, FuPriority.ARGUMENT);
			this.writeNewLine();
		}
	}

	writeElseIf()
	{
		this.write("else ");
	}

	openWhile(loop)
	{
		if (this.needCondXcrement(loop))
			super.openWhile(loop);
		else {
			this.write("while true");
			this.openChild();
			this.visitXcrement(loop.cond, false, true);
			this.write("let fuDoLoop = ");
			loop.cond.accept(this, FuPriority.ARGUMENT);
			this.writeNewLine();
			this.visitXcrement(loop.cond, true, true);
			this.write("if !fuDoLoop");
			this.openChild();
			this.writeLine("break");
			this.closeChild();
		}
	}

	writeForRange(indVar, cond, rangeStep)
	{
		if (rangeStep == 1) {
			this.writeExpr(indVar.value, FuPriority.SHIFT);
			switch (cond.op) {
			case FuToken.LESS:
				this.write("..<");
				cond.right.accept(this, FuPriority.SHIFT);
				break;
			case FuToken.LESS_OR_EQUAL:
				this.write("...");
				cond.right.accept(this, FuPriority.SHIFT);
				break;
			default:
				throw new Error();
			}
		}
		else {
			this.write("stride(from: ");
			this.writeExpr(indVar.value, FuPriority.ARGUMENT);
			switch (cond.op) {
			case FuToken.LESS:
			case FuToken.GREATER:
				this.write(", to: ");
				this.writeExpr(cond.right, FuPriority.ARGUMENT);
				break;
			case FuToken.LESS_OR_EQUAL:
			case FuToken.GREATER_OR_EQUAL:
				this.write(", through: ");
				this.writeExpr(cond.right, FuPriority.ARGUMENT);
				break;
			default:
				throw new Error();
			}
			this.write(", by: ");
			this.visitLiteralLong(rangeStep, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
	}

	visitForeach(statement)
	{
		this.write("for ");
		if (statement.count() == 2) {
			this.writeChar(40);
			this.writeName(statement.getVar());
			this.write(", ");
			this.writeName(statement.getValueVar());
			this.writeChar(41);
		}
		else
			this.writeName(statement.getVar());
		this.write(" in ");
		let klass = statement.collection.type;
		switch (klass.class.id) {
		case FuId.STRING_CLASS:
			this.writePostfix(statement.collection, ".unicodeScalars");
			break;
		case FuId.SORTED_SET_CLASS:
			this.writePostfix(statement.collection, ".sorted()");
			break;
		case FuId.SORTED_DICTIONARY_CLASS:
			this.writePostfix(statement.collection, klass.getKeyType().nullable ? ".sorted(by: { $0.key! < $1.key! })" : ".sorted(by: { $0.key < $1.key })");
			break;
		default:
			this.writeExpr(statement.collection, FuPriority.ARGUMENT);
			break;
		}
		this.writeChild(statement.body);
	}

	visitLock(statement)
	{
		statement.lock.accept(this, FuPriority.PRIMARY);
		this.writeLine(".lock()");
		this.write("do");
		this.openChild();
		this.write("defer { ");
		statement.lock.accept(this, FuPriority.PRIMARY);
		this.writeLine(".unlock() }");
		statement.body.acceptStatement(this);
		this.closeChild();
	}

	writeResultVar()
	{
		this.write("let result: ");
		this.#writePromotedType(this.currentMethod.type);
	}

	#writeSwiftCaseValue(statement, value)
	{
		let symbol;
		let klass;
		let when1;
		if ((symbol = value) instanceof FuSymbolReference && (klass = symbol.symbol) instanceof FuClass) {
			this.write("is ");
			this.write(klass.name);
		}
		else if (value instanceof FuVar) {
			const def = value;
			this.write("let ");
			this.#writeCamelCaseNotKeyword(def.name);
			this.write(" as ");
			this.#writePromotedType(def.type);
		}
		else if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
			this.#writeSwiftCaseValue(statement, when1.left);
			this.write(" where ");
			this.writeExpr(when1.right, FuPriority.ARGUMENT);
		}
		else
			this.writeCoerced(statement.value.type, value, FuPriority.ARGUMENT);
	}

	#writeSwiftSwitchCaseBody(statement, body)
	{
		this.indent++;
		this.visitXcrement(statement.value, true, true);
		this.#initVarsAtIndent();
		this.writeSwitchCaseBody(body);
		this.indent--;
	}

	visitSwitch(statement)
	{
		this.visitXcrement(statement.value, false, true);
		this.write("switch ");
		this.writeExpr(statement.value, FuPriority.ARGUMENT);
		this.writeLine(" {");
		for (const kase of statement.cases) {
			this.write("case ");
			for (let i = 0; i < kase.values.length; i++) {
				this.writeComma(i);
				this.#writeSwiftCaseValue(statement, kase.values[i]);
			}
			this.writeCharLine(58);
			this.#writeSwiftSwitchCaseBody(statement, kase.body);
		}
		if (statement.defaultBody.length > 0) {
			this.writeLine("default:");
			this.#writeSwiftSwitchCaseBody(statement, statement.defaultBody);
		}
		this.writeCharLine(125);
	}

	writeException()
	{
		this.write("Error");
	}

	visitThrow(statement)
	{
		if (statement.message != null)
			this.visitXcrement(statement.message, false, true);
		this.write("throw ");
		if (statement.class.name == "Exception") {
			this.#throwException = true;
			this.write("FuError.error(");
			if (statement.message != null)
				this.writeExpr(statement.message, FuPriority.ARGUMENT);
			else
				this.write("\"\"");
		}
		else {
			this.write(statement.class.name);
			this.writeChar(40);
		}
		this.writeCharLine(41);
	}

	#writeReadOnlyParameter(param)
	{
		this.write("fuParam");
		this.writePascalCase(param.name);
	}

	writeParameter(param)
	{
		this.write("_ ");
		if (param.isAssigned)
			this.#writeReadOnlyParameter(param);
		else
			this.writeName(param);
		this.write(": ");
		this.#writePromotedType(param.type);
	}

	visitEnumValue(konst, previous)
	{
		this.writeDoc(konst.documentation);
		this.write("static let ");
		this.writeName(konst);
		this.write(" = ");
		this.write(konst.parent.name);
		this.writeChar(40);
		let i = konst.value.intValue();
		if (i == 0)
			this.write("[]");
		else {
			this.write("rawValue: ");
			this.visitLiteralLong(BigInt(i), FuPriority.ARGUMENT);
		}
		this.writeCharLine(41);
	}

	writeEnum(enu)
	{
		this.writeNewLine();
		this.writeDoc(enu.documentation);
		this.writePublic(enu);
		if (enu instanceof FuEnumFlags) {
			this.write("struct ");
			this.write(enu.name);
			this.writeLine(": OptionSet");
			this.openBlock();
			this.writeLine("let rawValue: Int");
			enu.acceptValues(this);
		}
		else {
			this.write("enum ");
			this.write(enu.name);
			if (enu.hasExplicitValue)
				this.write(": Int");
			this.writeNewLine();
			this.openBlock();
			const valueToConst = {};
			for (let symbol = enu.first; symbol != null; symbol = symbol.next) {
				let konst;
				if ((konst = symbol) instanceof FuConst) {
					this.writeDoc(konst.documentation);
					let i = konst.value.intValue();
					if (valueToConst.hasOwnProperty(i)) {
						this.write("static let ");
						this.writeName(konst);
						this.write(" = ");
						this.writeName(valueToConst[i]);
					}
					else {
						this.write("case ");
						this.writeName(konst);
						if (!(konst.value instanceof FuImplicitEnumValue)) {
							this.write(" = ");
							this.visitLiteralLong(BigInt(i), FuPriority.ARGUMENT);
						}
						valueToConst[i] = konst;
					}
					this.writeNewLine();
				}
			}
		}
		this.closeBlock();
	}

	#writeVisibility(visibility)
	{
		switch (visibility) {
		case FuVisibility.PRIVATE:
			this.write("private ");
			break;
		case FuVisibility.INTERNAL:
			this.write("fileprivate ");
			break;
		case FuVisibility.PROTECTED:
		case FuVisibility.PUBLIC:
			this.write("public ");
			break;
		default:
			throw new Error();
		}
	}

	writeConst(konst)
	{
		this.writeNewLine();
		this.writeDoc(konst.documentation);
		this.#writeVisibility(konst.visibility);
		this.write("static let ");
		this.writeName(konst);
		this.write(" = ");
		if (konst.type.id == FuId.INT_TYPE || konst.type instanceof FuEnum || konst.type.id == FuId.STRING_PTR_TYPE)
			konst.value.accept(this, FuPriority.ARGUMENT);
		else {
			this.#writeType(konst.type);
			this.writeChar(40);
			konst.value.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
		}
		this.writeNewLine();
	}

	writeField(field)
	{
		this.writeNewLine();
		this.writeDoc(field.documentation);
		this.#writeVisibility(field.visibility);
		let klass;
		if ((klass = field.type) instanceof FuClassType && klass.class.id != FuId.STRING_CLASS && !(klass instanceof FuOwningType))
			this.write("unowned ");
		this.writeVar(field);
		if (field.value == null && !field.type.nullable) {
			if (field.type instanceof FuNumericType || field.type instanceof FuEnum || field.type instanceof FuStringType) {
				this.write(" = ");
				this.#writeDefaultValue(field.type);
			}
			else if (field.type instanceof FuClassType) {
				if (!field.type.isFinal())
					this.writeChar(33);
			}
		}
		else if (field.isAssignableStorage())
			this.writeChar(33);
		this.writeNewLine();
	}

	writeParameterDoc(param, first)
	{
		this.write("/// - Parameter ");
		this.writeName(param);
		this.write(": ");
		this.writeDocPara(param.documentation.summary, false);
		this.writeNewLine();
	}

	writeThrowsDoc(decl)
	{
		this.write("/// - Throws: `");
		this.writeExceptionClass(decl.symbol);
		this.write("` ");
		this.writeDocPara(decl.documentation.summary, false);
		this.writeNewLine();
	}

	writeMethod(method)
	{
		this.writeNewLine();
		this.writeDoc(method.documentation);
		this.writeParametersAndThrowsDoc(method);
		switch (method.callType) {
		case FuCallType.STATIC:
			this.#writeVisibility(method.visibility);
			this.write("static ");
			break;
		case FuCallType.NORMAL:
			this.#writeVisibility(method.visibility);
			break;
		case FuCallType.ABSTRACT:
		case FuCallType.VIRTUAL:
			this.write(method.visibility == FuVisibility.INTERNAL ? "fileprivate " : "open ");
			break;
		case FuCallType.OVERRIDE:
			this.write(method.visibility == FuVisibility.INTERNAL ? "fileprivate " : "open ");
			this.write("override ");
			break;
		case FuCallType.SEALED:
			this.#writeVisibility(method.visibility);
			this.write("final override ");
			break;
		}
		if (method.id == FuId.CLASS_TO_STRING)
			this.write("var description: String");
		else {
			this.write("func ");
			this.writeName(method);
			this.writeParameters(method, method.id != FuId.MAIN);
			if (method.throws.length > 0)
				this.write(" throws");
			if (method.type.id != FuId.VOID_TYPE) {
				this.write(" -> ");
				this.#writePromotedType(method.type);
			}
		}
		this.writeNewLine();
		this.openBlock();
		if (method.callType == FuCallType.ABSTRACT)
			this.writeLine("preconditionFailure(\"Abstract method called\")");
		else {
			for (let param = method.firstParameter(); param != null; param = param.nextVar()) {
				if (param.isAssigned) {
					this.write("var ");
					this.writeTypeAndName(param);
					this.write(" = ");
					this.#writeReadOnlyParameter(param);
					this.writeNewLine();
				}
			}
			this.#initVarsAtIndent();
			this.currentMethod = method;
			method.body.acceptStatement(this);
			this.currentMethod = null;
		}
		this.closeBlock();
	}

	writeClass(klass, program)
	{
		this.writeNewLine();
		this.writeDoc(klass.documentation);
		this.writePublic(klass);
		if (klass.callType == FuCallType.SEALED)
			this.write("final ");
		this.startClass(klass, "", ": ");
		if (klass.addsToString()) {
			this.writeChar(klass.hasBaseClass() ? 44 : 58);
			this.write(" CustomStringConvertible");
		}
		this.writeNewLine();
		this.openBlock();
		if (this.needsConstructor(klass)) {
			if (klass.constructor_ != null) {
				this.writeDoc(klass.constructor_.documentation);
				this.#writeVisibility(klass.constructor_.visibility);
			}
			else
				this.write("fileprivate ");
			if (klass.hasBaseClass())
				this.write("override ");
			this.writeLine("init()");
			this.openBlock();
			this.#initVarsAtIndent();
			this.writeConstructorBody(klass);
			this.closeBlock();
		}
		this.writeMembers(klass, true);
		this.closeBlock();
	}

	#writeLibrary()
	{
		if (this.#throwException) {
			this.writeNewLine();
			this.writeLine("public enum FuError: Error");
			this.openBlock();
			this.writeLine("case error(String)");
			this.closeBlock();
		}
		if (this.#arrayRef) {
			this.writeNewLine();
			this.writeLine("public class ArrayRef<T>: Sequence");
			this.openBlock();
			this.writeLine("var array: [T]");
			this.writeNewLine();
			this.writeLine("init(_ array: [T])");
			this.openBlock();
			this.writeLine("self.array = array");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("init(repeating: T, count: Int)");
			this.openBlock();
			this.writeLine("self.array = [T](repeating: repeating, count: count)");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("init(factory: () -> T, count: Int)");
			this.openBlock();
			this.writeLine("self.array = (1...count).map({_ in factory() })");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("subscript(index: Int) -> T");
			this.openBlock();
			this.writeLine("get");
			this.openBlock();
			this.writeLine("return array[index]");
			this.closeBlock();
			this.writeLine("set(value)");
			this.openBlock();
			this.writeLine("array[index] = value");
			this.closeBlock();
			this.closeBlock();
			this.writeLine("subscript(bounds: Range<Int>) -> ArraySlice<T>");
			this.openBlock();
			this.writeLine("get");
			this.openBlock();
			this.writeLine("return array[bounds]");
			this.closeBlock();
			this.writeLine("set(value)");
			this.openBlock();
			this.writeLine("array[bounds] = value");
			this.closeBlock();
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("func fill(_ value: T)");
			this.openBlock();
			this.writeLine("array = [T](repeating: value, count: array.count)");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("func fill(_ value: T, _ startIndex: Int, _ count: Int)");
			this.openBlock();
			this.writeLine("array[startIndex ..< startIndex + count] = ArraySlice(repeating: value, count: count)");
			this.closeBlock();
			this.writeNewLine();
			this.writeLine("public func makeIterator() -> IndexingIterator<Array<T>>");
			this.openBlock();
			this.writeLine("return array.makeIterator()");
			this.closeBlock();
			this.closeBlock();
		}
		if (this.#stringCharAt) {
			this.writeNewLine();
			this.writeLine("fileprivate func fuStringCharAt(_ s: String, _ offset: Int) -> Int");
			this.openBlock();
			this.writeLine("return Int(s.unicodeScalars[s.index(s.startIndex, offsetBy: offset)].value)");
			this.closeBlock();
		}
		if (this.#stringIndexOf) {
			this.writeNewLine();
			this.writeLine("fileprivate func fuStringIndexOf<S1: StringProtocol, S2: StringProtocol>(_ haystack: S1, _ needle: S2, _ startIndex: Int = 0, _ options: String.CompareOptions = .literal) -> Int");
			this.openBlock();
			this.writeLine("if needle.isEmpty { return startIndex }");
			this.writeLine("let range = haystack.index(haystack.startIndex, offsetBy: startIndex)..<haystack.endIndex");
			this.writeLine("guard let index = haystack.range(of: needle, options: options, range: range) else { return -1 }");
			this.writeLine("return haystack.distance(from: haystack.startIndex, to: index.lowerBound)");
			this.closeBlock();
		}
		if (this.#stringPad) {
			this.writeNewLine();
			this.writeLine("fileprivate func fuStringPad(_ s: String, _ width: Int) -> String");
			this.openBlock();
			this.writeLine("return s.count >= abs(width) ? s");
			this.writeLine("\t: width < 0 ? s.padding(toLength: -width, withPad: \" \", startingAt: 0)");
			this.writeLine("\t: String(repeating: \" \", count: width - s.count) + s");
			this.closeBlock();
		}
		if (this.#stringSubstring) {
			this.writeNewLine();
			this.writeLine("fileprivate func fuStringSubstring(_ s: String, _ offset: Int) -> Substring");
			this.openBlock();
			this.writeLine("return s[s.index(s.startIndex, offsetBy: offset)...]");
			this.closeBlock();
		}
	}

	#writeResources(resources)
	{
		if (Object.keys(resources).length == 0)
			return;
		this.#arrayRef = true;
		this.writeNewLine();
		this.writeLine("fileprivate final class FuResource");
		this.openBlock();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			this.write("static let ");
			this.writeResourceName(name);
			this.writeLine(" = ArrayRef<UInt8>([");
			this.writeChar(9);
			this.writeBytes(content);
			this.writeLine(" ])");
		}
		this.closeBlock();
	}

	#writeMain(main)
	{
		this.writeNewLine();
		if (main.throws.length > 0)
			this.write("try ");
		if (main.type.id == FuId.INT_TYPE)
			this.write("exit(Int32(");
		this.write(main.parent.name);
		this.write(".main(");
		if (main.parameters.count() == 1)
			this.write("Array(CommandLine.arguments[1...])");
		if (main.type.id == FuId.INT_TYPE)
			this.write("))");
		this.writeCharLine(41);
	}

	writeProgram(program, outputFile, namespace)
	{
		this.#system = program.system;
		this.#throwException = false;
		this.#arrayRef = false;
		this.#stringCharAt = false;
		this.#stringIndexOf = false;
		this.#stringPad = false;
		this.#stringSubstring = false;
		this.openStringWriter();
		this.writeTypes(program);
		this.createFile(null, outputFile);
		this.writeTopLevelNatives(program);
		if (program.main != null && program.main.type.id == FuId.INT_TYPE)
			this.include("Foundation");
		this.writeIncludes("import ", "");
		this.closeStringWriter();
		this.#writeLibrary();
		this.#writeResources(program.resources);
		if (program.main != null)
			this.#writeMain(program.main);
		this.closeFile();
	}
}

export class GenPy extends GenPySwift
{
	#childPass;
	#timeNs;
	#switchBreak;

	getTargetName()
	{
		return "Python";
	}

	writeBanner()
	{
		this.writeLine("# Generated automatically with \"fut\". Do not edit.");
	}

	startDocLine()
	{
	}

	writeDocCode(s)
	{
		switch (s) {
		case "true":
			this.write("True");
			break;
		case "false":
			this.write("False");
			break;
		case "null":
			this.write("None");
			break;
		default:
			this.write(s);
			break;
		}
	}

	getDocBullet()
	{
		return " * ";
	}

	#startDoc(doc)
	{
		this.write("\"\"\"");
		this.writeDocPara(doc.summary, false);
		if (doc.details.length > 0) {
			this.writeNewLine();
			for (const block of doc.details) {
				this.writeNewLine();
				this.writeDocBlock(block, false);
			}
		}
	}

	writeDoc(doc)
	{
		if (doc != null) {
			this.#startDoc(doc);
			this.writeLine("\"\"\"");
		}
	}

	writeParameterDoc(param, first)
	{
		if (first) {
			this.writeNewLine();
			this.writeNewLine();
		}
		this.write(":param ");
		this.writeName(param);
		this.write(": ");
		this.writeDocPara(param.documentation.summary, false);
		this.writeNewLine();
	}

	writeThrowsDoc(decl)
	{
		this.write(":raises ");
		this.writeExceptionClass(decl.symbol);
		this.write(": ");
		this.writeDocPara(decl.documentation.summary, false);
		this.writeNewLine();
	}

	#writePyDoc(method)
	{
		if (method.documentation == null)
			return;
		this.#startDoc(method.documentation);
		this.writeParametersAndThrowsDoc(method);
		this.writeLine("\"\"\"");
	}

	visitLiteralNull()
	{
		this.write("None");
	}

	visitLiteralFalse()
	{
		this.write("False");
	}

	visitLiteralTrue()
	{
		this.write("True");
	}

	#writeNameNotKeyword(name)
	{
		switch (name) {
		case "this":
			this.write("self");
			break;
		case "And":
		case "Array":
		case "As":
		case "Assert":
		case "Async":
		case "Await":
		case "Bool":
		case "Break":
		case "Class":
		case "Continue":
		case "Def":
		case "Del":
		case "Dict":
		case "Elif":
		case "Else":
		case "Enum":
		case "Except":
		case "Finally":
		case "For":
		case "From":
		case "Global":
		case "If":
		case "Import":
		case "In":
		case "Is":
		case "Lambda":
		case "Len":
		case "List":
		case "Math":
		case "Nonlocal":
		case "Not":
		case "Or":
		case "Pass":
		case "Raise":
		case "Re":
		case "Return":
		case "Str":
		case "Sys":
		case "Try":
		case "While":
		case "With":
		case "Yield":
		case "and":
		case "array":
		case "as":
		case "async":
		case "await":
		case "def":
		case "del":
		case "dict":
		case "elif":
		case "enum":
		case "except":
		case "finally":
		case "from":
		case "global":
		case "import":
		case "is":
		case "json":
		case "lambda":
		case "len":
		case "list":
		case "math":
		case "nonlocal":
		case "not":
		case "or":
		case "pass":
		case "raise":
		case "re":
		case "str":
		case "sys":
		case "try":
		case "with":
		case "yield":
			this.writeCamelCase(name);
			this.writeChar(95);
			break;
		default:
			this.writeLowercaseWithUnderscores(name);
			break;
		}
	}

	writeName(symbol)
	{
		if (symbol instanceof FuContainerType) {
			const container = symbol;
			if (!container.isPublic)
				this.writeChar(95);
			this.write(symbol.name);
		}
		else if (symbol instanceof FuConst) {
			const konst = symbol;
			if (konst.visibility != FuVisibility.PUBLIC)
				this.writeChar(95);
			this.writeUppercaseConstName(konst);
		}
		else if (symbol instanceof FuVar)
			this.#writeNameNotKeyword(symbol.name);
		else if (symbol instanceof FuMember) {
			const member = symbol;
			if (member.id == FuId.CLASS_TO_STRING)
				this.write("__str__");
			else if (member.visibility == FuVisibility.PUBLIC)
				this.#writeNameNotKeyword(symbol.name);
			else {
				this.writeChar(95);
				this.writeLowercaseWithUnderscores(symbol.name);
			}
		}
		else
			throw new Error();
	}

	#writePyClassAnnotation(type)
	{
		if (this.writtenTypes.has(type))
			this.writeName(type);
		else {
			this.writeChar(34);
			this.writeName(type);
			this.writeChar(34);
		}
	}

	#writeCollectionTypeAnnotation(name, klass)
	{
		this.write(name);
		this.writeChar(91);
		this.#writeTypeAnnotation(klass.getElementType(), klass.class.id == FuId.ARRAY_STORAGE_CLASS);
		if (klass.class.typeParameterCount == 2) {
			this.write(", ");
			this.#writeTypeAnnotation(klass.getValueType());
		}
		this.writeChar(93);
	}

	#writeTypeAnnotation(type, nullable = false)
	{
		if (type instanceof FuIntegerType)
			this.write("int");
		else if (type instanceof FuFloatingType)
			this.write("float");
		else if (type instanceof FuEnum) {
			const enu = type;
			if (enu.id == FuId.BOOL_TYPE)
				this.write("bool");
			else
				this.#writePyClassAnnotation(enu);
		}
		else if (type instanceof FuClassType) {
			const klass = type;
			nullable = nullable ? !(klass instanceof FuStorageType) : klass.nullable;
			switch (klass.class.id) {
			case FuId.NONE:
			case FuId.EXCEPTION_CLASS:
				if (nullable && !this.writtenTypes.has(klass.class)) {
					this.writeChar(34);
					this.writeName(klass.class);
					this.write(" | None\"");
					return;
				}
				this.#writePyClassAnnotation(klass.class);
				break;
			case FuId.STRING_CLASS:
				this.write("str");
				nullable = klass.nullable;
				break;
			case FuId.ARRAY_PTR_CLASS:
			case FuId.ARRAY_STORAGE_CLASS:
			case FuId.LIST_CLASS:
			case FuId.STACK_CLASS:
				let number;
				if (!((number = klass.getElementType()) instanceof FuNumericType))
					this.#writeCollectionTypeAnnotation("list", klass);
				else if (number.id == FuId.BYTE_RANGE) {
					this.write("bytearray");
					if (klass.class.id == FuId.ARRAY_PTR_CLASS && !(klass instanceof FuReadWriteClassType))
						this.write(" | bytes");
				}
				else {
					this.include("array");
					this.write("array.array");
				}
				break;
			case FuId.QUEUE_CLASS:
				this.include("collections");
				this.#writeCollectionTypeAnnotation("collections.deque", klass);
				break;
			case FuId.PRIORITY_QUEUE_CLASS:
				this.write("list[tuple[");
				this.#writeTypeAnnotation(klass.typeArg1);
				this.write(", ");
				this.#writeTypeAnnotation(klass.typeArg0);
				this.write("]]");
				break;
			case FuId.HASH_SET_CLASS:
			case FuId.SORTED_SET_CLASS:
				this.#writeCollectionTypeAnnotation("set", klass);
				break;
			case FuId.DICTIONARY_CLASS:
			case FuId.SORTED_DICTIONARY_CLASS:
			case FuId.ORDERED_DICTIONARY_CLASS:
				this.#writeCollectionTypeAnnotation("dict", klass);
				break;
			case FuId.TEXT_WRITER_CLASS:
				this.include("io");
				this.write("io.TextIOBase");
				break;
			case FuId.STRING_WRITER_CLASS:
				this.include("io");
				this.write("io.StringIO");
				break;
			case FuId.REGEX_CLASS:
				this.include("re");
				this.write("re.Pattern");
				break;
			case FuId.MATCH_CLASS:
				this.include("re");
				this.write("re.Match");
				break;
			case FuId.JSON_ELEMENT_CLASS:
				this.write("dict | list | str | float | bool | None");
				break;
			case FuId.LOCK_CLASS:
				this.include("threading");
				this.write("threading.RLock");
				break;
			default:
				throw new Error();
			}
			if (nullable)
				this.write(" | None");
		}
		else
			throw new Error();
	}

	writeTypeAndName(value)
	{
		this.writeName(value);
		this.write(": ");
		this.#writeTypeAnnotation(value.type);
	}

	writeLocalName(symbol, parent)
	{
		let forEach;
		if ((forEach = symbol.parent) instanceof FuForeach && forEach.collection.type instanceof FuStringType) {
			this.write("ord(");
			this.#writeNameNotKeyword(symbol.name);
			this.writeChar(41);
		}
		else
			super.writeLocalName(symbol, parent);
	}

	static #getArrayCode(type)
	{
		switch (type.id) {
		case FuId.S_BYTE_RANGE:
			return 98;
		case FuId.BYTE_RANGE:
			return 66;
		case FuId.SHORT_RANGE:
			return 104;
		case FuId.U_SHORT_RANGE:
			return 72;
		case FuId.INT_TYPE:
			return 105;
		case FuId.N_INT_TYPE:
		case FuId.LONG_TYPE:
			return 113;
		case FuId.FLOAT_TYPE:
			return 102;
		case FuId.DOUBLE_TYPE:
			return 100;
		default:
			throw new Error();
		}
	}

	visitAggregateInitializer(expr)
	{
		let array = expr.type;
		let number;
		if ((number = array.getElementType()) instanceof FuNumericType) {
			let c = GenPy.#getArrayCode(number);
			if (c == 66)
				this.write("bytes(");
			else {
				this.include("array");
				this.write("array.array(\"");
				this.writeChar(c);
				this.write("\", ");
			}
			super.visitAggregateInitializer(expr);
			this.writeChar(41);
		}
		else
			super.visitAggregateInitializer(expr);
	}

	visitInterpolatedString(expr, parent)
	{
		this.write("f\"");
		for (const part of expr.parts) {
			this.writeDoublingBraces(part.prefix);
			this.writeChar(123);
			part.argument.accept(this, FuPriority.ARGUMENT);
			this.writePyFormat(part);
		}
		this.writeDoublingBraces(expr.suffix);
		this.writeChar(34);
	}

	visitPrefixExpr(expr, parent)
	{
		if (expr.op == FuToken.EXCLAMATION_MARK) {
			if (parent > FuPriority.COND_AND)
				this.writeChar(40);
			this.write("not ");
			expr.inner.accept(this, FuPriority.OR);
			if (parent > FuPriority.COND_AND)
				this.writeChar(41);
		}
		else
			super.visitPrefixExpr(expr, parent);
	}

	getReferenceEqOp(not)
	{
		return not ? " is not " : " is ";
	}

	writeCharAt(expr)
	{
		this.write("ord(");
		this.writeIndexingExpr(expr, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	writeStringLength(expr)
	{
		this.writeCall("len", expr);
	}

	writeArrayLength(expr, parent)
	{
		this.writeCall("len", expr);
	}

	visitSymbolReference(expr, parent)
	{
		switch (expr.symbol.id) {
		case FuId.CONSOLE_ERROR:
			this.include("sys");
			this.write("sys.stderr");
			break;
		case FuId.CONSOLE_OUT:
			this.include("sys");
			this.write("sys.stdout");
			break;
		case FuId.LIST_COUNT:
		case FuId.QUEUE_COUNT:
		case FuId.STACK_COUNT:
		case FuId.PRIORITY_QUEUE_COUNT:
		case FuId.HASH_SET_COUNT:
		case FuId.SORTED_SET_COUNT:
		case FuId.DICTIONARY_COUNT:
		case FuId.SORTED_DICTIONARY_COUNT:
		case FuId.ORDERED_DICTIONARY_COUNT:
			this.writeStringLength(expr.left);
			break;
		case FuId.MATH_NA_N:
			this.include("math");
			this.write("math.nan");
			break;
		case FuId.MATH_NEGATIVE_INFINITY:
			this.include("math");
			this.write("-math.inf");
			break;
		case FuId.MATH_POSITIVE_INFINITY:
			this.include("math");
			this.write("math.inf");
			break;
		default:
			if (!this.writeJavaMatchProperty(expr, parent))
				super.visitSymbolReference(expr, parent);
			break;
		}
	}

	visitBinaryExpr(expr, parent)
	{
		switch (expr.op) {
		case FuToken.SLASH:
			if (expr.type instanceof FuIntegerType) {
				let floorDiv;
				let leftRange;
				let rightRange;
				if ((leftRange = expr.left) instanceof FuRangeType && leftRange.min >= 0 && (rightRange = expr.right) instanceof FuRangeType && rightRange.min >= 0) {
					if (parent > FuPriority.OR)
						this.writeChar(40);
					floorDiv = true;
				}
				else {
					this.write("int(");
					floorDiv = false;
				}
				expr.left.accept(this, FuPriority.MUL);
				this.write(floorDiv ? " // " : " / ");
				expr.right.accept(this, FuPriority.PRIMARY);
				if (!floorDiv || parent > FuPriority.OR)
					this.writeChar(41);
			}
			else
				super.visitBinaryExpr(expr, parent);
			break;
		case FuToken.COND_AND:
			this.writeBinaryExpr(expr, parent > FuPriority.COND_AND || parent == FuPriority.COND_OR, FuPriority.COND_AND, " and ", FuPriority.COND_AND);
			break;
		case FuToken.COND_OR:
			this.writeBinaryExpr2(expr, parent, FuPriority.COND_OR, " or ");
			break;
		case FuToken.ASSIGN:
			if (this.atLineStart) {
				let rightBinary;
				for (let right = expr.right; (rightBinary = right) instanceof FuBinaryExpr && rightBinary.hasSideEffect(); right = rightBinary.right) {
					if (rightBinary.op != FuToken.ASSIGN) {
						this.visitBinaryExpr(rightBinary, FuPriority.STATEMENT);
						this.writeNewLine();
						break;
					}
				}
			}
			expr.left.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			{
				let rightBinary;
				((rightBinary = expr.right) instanceof FuBinaryExpr && rightBinary.hasSideEffect() && rightBinary.op != FuToken.ASSIGN ? rightBinary.left : expr.right).accept(this, FuPriority.ASSIGN);
			}
			break;
		case FuToken.ADD_ASSIGN:
		case FuToken.SUB_ASSIGN:
		case FuToken.MUL_ASSIGN:
		case FuToken.DIV_ASSIGN:
		case FuToken.MOD_ASSIGN:
		case FuToken.AND_ASSIGN:
		case FuToken.OR_ASSIGN:
		case FuToken.XOR_ASSIGN:
		case FuToken.SHIFT_LEFT_ASSIGN:
		case FuToken.SHIFT_RIGHT_ASSIGN:
			{
				let right = expr.right;
				let rightBinary;
				if ((rightBinary = right) instanceof FuBinaryExpr && rightBinary.hasSideEffect()) {
					this.visitBinaryExpr(rightBinary, FuPriority.STATEMENT);
					this.writeNewLine();
					right = rightBinary.left;
				}
				expr.left.accept(this, FuPriority.ASSIGN);
				this.writeChar(32);
				if (expr.op == FuToken.DIV_ASSIGN && expr.type instanceof FuIntegerType)
					this.writeChar(47);
				this.write(expr.getOpString());
				this.writeChar(32);
				right.accept(this, FuPriority.ARGUMENT);
			}
			break;
		case FuToken.IS:
			this.write("isinstance(");
			let klass;
			if (expr.right instanceof FuSymbolReference) {
				const symbol = expr.right;
				klass = symbol.symbol;
			}
			else if (expr.right instanceof FuVar) {
				const def = expr.right;
				this.writeName(def);
				this.write(" := ");
				klass = def.type.asClassType().class;
			}
			else
				throw new Error();
			expr.left.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			this.writeName(klass);
			this.writeChar(41);
			break;
		default:
			super.visitBinaryExpr(expr, parent);
			break;
		}
	}

	writeCoercedSelect(type, expr, parent)
	{
		if (parent > FuPriority.SELECT)
			this.writeChar(40);
		this.writeCoerced(type, expr.onTrue, FuPriority.SELECT);
		this.write(" if ");
		expr.cond.accept(this, FuPriority.SELECT_COND);
		this.write(" else ");
		this.writeCoerced(type, expr.onFalse, FuPriority.SELECT);
		if (parent > FuPriority.SELECT)
			this.writeChar(41);
	}

	#writeDefaultValue(type)
	{
		if (type instanceof FuNumericType)
			this.writeChar(48);
		else {
			let enu;
			if ((enu = type) instanceof FuEnum) {
				if (type.id == FuId.BOOL_TYPE)
					this.visitLiteralFalse();
				else {
					this.writeName(enu);
					this.writeChar(46);
					this.writeUppercaseWithUnderscores(enu.getFirstValue().name);
				}
			}
			else if ((type.id == FuId.STRING_PTR_TYPE && !type.nullable) || type.id == FuId.STRING_STORAGE_TYPE)
				this.write("\"\"");
			else
				this.write("None");
		}
	}

	#writePyNewArray(elementType, value, lengthExpr)
	{
		if (elementType instanceof FuStorageType) {
			this.write("[ ");
			this.writeNewStorage(elementType);
			this.write(" for _ in range(");
			lengthExpr.accept(this, FuPriority.ARGUMENT);
			this.write(") ]");
		}
		else if (elementType instanceof FuNumericType) {
			let c = GenPy.#getArrayCode(elementType);
			if (c == 66 && (value == null || value.isLiteralZero()))
				this.writeCall("bytearray", lengthExpr);
			else {
				this.include("array");
				this.write("array.array(\"");
				this.writeChar(c);
				this.write("\", [ ");
				if (value == null)
					this.writeChar(48);
				else
					value.accept(this, FuPriority.ARGUMENT);
				this.write(" ]) * ");
				lengthExpr.accept(this, FuPriority.MUL);
			}
		}
		else {
			this.write("[ ");
			if (value == null)
				this.#writeDefaultValue(elementType);
			else
				value.accept(this, FuPriority.ARGUMENT);
			this.write(" ] * ");
			lengthExpr.accept(this, FuPriority.MUL);
		}
	}

	writeNewArray(elementType, lengthExpr, parent)
	{
		this.#writePyNewArray(elementType, null, lengthExpr);
	}

	writeArrayStorageInit(array, value)
	{
		this.write(" = ");
		this.#writePyNewArray(array.getElementType(), null, array.lengthExpr);
	}

	writeNew(klass, parent)
	{
		switch (klass.class.id) {
		case FuId.LIST_CLASS:
		case FuId.STACK_CLASS:
			let number;
			if ((number = klass.getElementType()) instanceof FuNumericType) {
				let c = GenPy.#getArrayCode(number);
				if (c == 66)
					this.write("bytearray()");
				else {
					this.include("array");
					this.write("array.array(\"");
					this.writeChar(c);
					this.write("\")");
				}
			}
			else
				this.write("[]");
			break;
		case FuId.QUEUE_CLASS:
			this.include("collections");
			this.write("collections.deque()");
			break;
		case FuId.PRIORITY_QUEUE_CLASS:
			this.write("[]");
			break;
		case FuId.HASH_SET_CLASS:
		case FuId.SORTED_SET_CLASS:
			this.write("set()");
			break;
		case FuId.DICTIONARY_CLASS:
		case FuId.SORTED_DICTIONARY_CLASS:
		case FuId.ORDERED_DICTIONARY_CLASS:
			this.write("{}");
			break;
		case FuId.STRING_WRITER_CLASS:
			this.include("io");
			this.write("io.StringIO()");
			break;
		case FuId.LOCK_CLASS:
			this.include("threading");
			this.write("threading.RLock()");
			break;
		default:
			this.writeName(klass.class);
			this.write("()");
			break;
		}
	}

	#writeSlice(startIndex, length)
	{
		this.writeChar(91);
		startIndex.accept(this, FuPriority.ARGUMENT);
		this.writeChar(58);
		if (length != null)
			this.writeAdd(startIndex, length);
		this.writeChar(93);
	}

	#writeAssignSorted(obj, byteArray)
	{
		this.write(" = ");
		let c = GenPy.#getArrayCode(obj.type.asClassType().getElementType());
		if (c == 66) {
			this.write(byteArray);
			this.writeChar(40);
		}
		else {
			this.include("array");
			this.write("array.array(\"");
			this.writeChar(c);
			this.write("\", ");
		}
		this.write("sorted(");
	}

	#writeAllAny(function_, obj, args)
	{
		this.write(function_);
		this.writeChar(40);
		let lambda = args[0];
		lambda.body.accept(this, FuPriority.ARGUMENT);
		this.write(" for ");
		this.writeName(lambda.first);
		this.write(" in ");
		obj.accept(this, FuPriority.ARGUMENT);
		this.writeChar(41);
	}

	#writeBitConverterIntFloat(from, to, arg)
	{
		this.include("struct");
		this.write("struct.unpack(\"");
		this.writeChar(to);
		this.write("\", struct.pack(\"");
		this.writeChar(from);
		this.write("\", ");
		arg.accept(this, FuPriority.ARGUMENT);
		this.write("))[0]");
	}

	#writePyRegexOptions(args)
	{
		this.include("re");
		this.writeRegexOptions(args, ", ", " | ", "", "re.I", "re.M", "re.S");
	}

	#writeRegexSearch(args)
	{
		this.write("re.search(");
		args[1].accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		args[0].accept(this, FuPriority.ARGUMENT);
		this.#writePyRegexOptions(args);
		this.writeChar(41);
	}

	#writeJsonElementIs(obj, name)
	{
		this.write("isinstance(");
		obj.accept(this, FuPriority.ARGUMENT);
		this.write(", ");
		this.write(name);
		this.writeChar(41);
	}

	writeCallExpr(type, obj, method, args, parent)
	{
		switch (method.id) {
		case FuId.NONE:
		case FuId.CLASS_TO_STRING:
		case FuId.STRING_REPLACE:
		case FuId.QUEUE_CLEAR:
		case FuId.STACK_POP:
		case FuId.HASH_SET_ADD:
		case FuId.HASH_SET_CLEAR:
		case FuId.HASH_SET_REMOVE:
		case FuId.SORTED_SET_ADD:
		case FuId.SORTED_SET_CLEAR:
		case FuId.SORTED_SET_REMOVE:
		case FuId.DICTIONARY_CLEAR:
		case FuId.SORTED_DICTIONARY_CLEAR:
		case FuId.ORDERED_DICTIONARY_CLEAR:
		case FuId.TEXT_WRITER_FLUSH:
			if (obj == null)
				this.writeLocalName(method, FuPriority.PRIMARY);
			else if (GenPy.isReferenceTo(obj, FuId.BASE_PTR)) {
				this.writeName(method.parent);
				this.writeChar(46);
				this.writeName(method);
				this.write("(self");
				if (args.length > 0) {
					this.write(", ");
					this.writeCoercedArgs(method, args);
				}
				this.writeChar(41);
				break;
			}
			else {
				obj.accept(this, FuPriority.PRIMARY);
				this.writeChar(46);
				this.writeName(method);
			}
			this.writeCoercedArgsInParentheses(method, args);
			break;
		case FuId.ENUM_FROM_INT:
			this.writeName(type);
			this.writeInParentheses(args);
			break;
		case FuId.ENUM_TO_INT:
			this.writePostfix(obj, ".value");
			break;
		case FuId.ENUM_HAS_FLAG:
		case FuId.STRING_CONTAINS:
		case FuId.ARRAY_CONTAINS:
		case FuId.LIST_CONTAINS:
		case FuId.HASH_SET_CONTAINS:
		case FuId.SORTED_SET_CONTAINS:
		case FuId.DICTIONARY_CONTAINS_KEY:
		case FuId.SORTED_DICTIONARY_CONTAINS_KEY:
		case FuId.ORDERED_DICTIONARY_CONTAINS_KEY:
			this.writeContains(obj, args[0], parent);
			break;
		case FuId.STRING_ENDS_WITH:
			this.writeMethodCall(obj, "endswith", args[0]);
			break;
		case FuId.STRING_INDEX_OF:
			this.writeMethodCall(obj, "find", args[0], args.length == 2 ? args[1] : null);
			break;
		case FuId.STRING_LAST_INDEX_OF:
			this.writeMethodCall(obj, "rfind", args[0]);
			break;
		case FuId.STRING_STARTS_WITH:
			this.writeMethodCall(obj, "startswith", args[0]);
			break;
		case FuId.STRING_SUBSTRING:
			obj.accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[0], args.length == 2 ? args[1] : null);
			break;
		case FuId.STRING_TO_LOWER:
			this.writePostfix(obj, ".lower()");
			break;
		case FuId.STRING_TO_UPPER:
			this.writePostfix(obj, ".upper()");
			break;
		case FuId.ARRAY_BINARY_SEARCH_ALL:
			this.include("bisect");
			this.writeCall("bisect.bisect_left", obj, args[0]);
			break;
		case FuId.ARRAY_BINARY_SEARCH_PART:
			this.include("bisect");
			this.write("bisect.bisect_left(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.ARRAY_COPY_TO:
		case FuId.LIST_COPY_TO:
			args[1].accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[2], args[3]);
			this.write(" = ");
			obj.accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[0], args[3]);
			break;
		case FuId.ARRAY_FILL_ALL:
		case FuId.ARRAY_FILL_PART:
			obj.accept(this, FuPriority.PRIMARY);
			if (args.length == 1) {
				this.write("[:] = ");
				let array = obj.type;
				this.#writePyNewArray(array.getElementType(), args[0], array.lengthExpr);
			}
			else {
				this.#writeSlice(args[1], args[2]);
				this.write(" = ");
				this.#writePyNewArray(obj.type.asClassType().getElementType(), args[0], args[2]);
			}
			break;
		case FuId.ARRAY_SORT_ALL:
		case FuId.LIST_SORT_ALL:
			obj.accept(this, FuPriority.ASSIGN);
			this.#writeAssignSorted(obj, "bytearray");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write("))");
			break;
		case FuId.ARRAY_SORT_PART:
		case FuId.LIST_SORT_PART:
			obj.accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[0], args[1]);
			this.#writeAssignSorted(obj, "bytes");
			obj.accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[0], args[1]);
			this.write("))");
			break;
		case FuId.LIST_ADD:
			this.writeListAdd(obj, "append", args);
			break;
		case FuId.LIST_ADD_RANGE:
			if (obj instanceof FuSymbolReference) {
				obj.accept(this, FuPriority.ASSIGN);
				this.write(" += ");
				args[0].accept(this, FuPriority.ARGUMENT);
			}
			else
				this.writeMethodCall(obj, "extend", args[0]);
			break;
		case FuId.LIST_ALL:
			this.#writeAllAny("all", obj, args);
			break;
		case FuId.LIST_ANY:
			this.#writeAllAny("any", obj, args);
			break;
		case FuId.LIST_CLEAR:
		case FuId.STACK_CLEAR:
			let number;
			if ((number = obj.type.asClassType().getElementType()) instanceof FuNumericType && GenPy.#getArrayCode(number) != 66) {
				this.write("del ");
				this.writePostfix(obj, "[:]");
			}
			else
				this.writePostfix(obj, ".clear()");
			break;
		case FuId.LIST_INDEX_OF:
			if (parent > FuPriority.SELECT)
				this.writeChar(40);
			this.writeMethodCall(obj, "index", args[0]);
			this.write(" if ");
			this.writeContains(obj, args[0], FuPriority.ARGUMENT);
			this.write(" else -1");
			if (parent > FuPriority.SELECT)
				this.writeChar(41);
			break;
		case FuId.LIST_INSERT:
			this.writeListInsert(obj, "insert", args);
			break;
		case FuId.LIST_LAST:
		case FuId.STACK_PEEK:
			this.writePostfix(obj, "[-1]");
			break;
		case FuId.LIST_REMOVE_AT:
			this.write("del ");
			this.writeIndexing(obj, args[0]);
			break;
		case FuId.DICTIONARY_REMOVE:
		case FuId.SORTED_DICTIONARY_REMOVE:
		case FuId.ORDERED_DICTIONARY_REMOVE:
			this.writePostfix(obj, ".pop(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", None)");
			break;
		case FuId.LIST_REMOVE_RANGE:
			this.write("del ");
			obj.accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[0], args[1]);
			break;
		case FuId.QUEUE_DEQUEUE:
			this.writePostfix(obj, ".popleft()");
			break;
		case FuId.QUEUE_ENQUEUE:
		case FuId.STACK_PUSH:
			this.writeListAppend(obj, args);
			break;
		case FuId.QUEUE_PEEK:
			this.writePostfix(obj, "[0]");
			break;
		case FuId.PRIORITY_QUEUE_CLEAR:
			this.writePostfix(obj, ".clear()");
			break;
		case FuId.PRIORITY_QUEUE_DEQUEUE:
			this.include("heapq");
			this.write("heapq.heappop(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(")[1]");
			break;
		case FuId.PRIORITY_QUEUE_ENQUEUE:
			this.include("heapq");
			this.write("heapq.heappush(");
			obj.accept(this, FuPriority.ARGUMENT);
			this.write(", (");
			args[1].accept(this, FuPriority.ARGUMENT);
			this.write(", ");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write("))");
			break;
		case FuId.PRIORITY_QUEUE_PEEK:
			this.writePostfix(obj, "[0][1]");
			break;
		case FuId.DICTIONARY_ADD:
			this.writeDictionaryAdd(obj, args);
			break;
		case FuId.TEXT_WRITER_WRITE:
			this.write("print(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", end=\"\", file=");
			obj.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_CHAR:
		case FuId.TEXT_WRITER_WRITE_CODE_POINT:
			this.writeMethodCall(obj, "write(chr", args[0]);
			this.writeChar(41);
			break;
		case FuId.TEXT_WRITER_WRITE_LINE:
			this.write("print(");
			if (args.length == 1) {
				args[0].accept(this, FuPriority.ARGUMENT);
				this.write(", ");
			}
			this.write("file=");
			obj.accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.CONSOLE_READ_LINE:
			this.write("input()");
			break;
		case FuId.CONSOLE_WRITE:
			this.write("print(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.write(", end=\"\")");
			break;
		case FuId.CONSOLE_WRITE_LINE:
			this.write("print(");
			if (args.length == 1)
				args[0].accept(this, FuPriority.ARGUMENT);
			this.writeChar(41);
			break;
		case FuId.STRING_WRITER_CLEAR:
			this.writePostfix(obj, ".seek(0)");
			this.writeNewLine();
			this.writePostfix(obj, ".truncate(0)");
			break;
		case FuId.STRING_WRITER_TO_STRING:
			this.writePostfix(obj, ".getvalue()");
			break;
		case FuId.BIT_CONVERTER_INT32_BITS_TO_SINGLE:
			this.#writeBitConverterIntFloat(105, 102, args[0]);
			break;
		case FuId.BIT_CONVERTER_INT64_BITS_TO_DOUBLE:
			this.#writeBitConverterIntFloat(113, 100, args[0]);
			break;
		case FuId.BIT_CONVERTER_SINGLE_TO_INT32_BITS:
			this.#writeBitConverterIntFloat(102, 105, args[0]);
			break;
		case FuId.BIT_CONVERTER_DOUBLE_TO_INT64_BITS:
			this.#writeBitConverterIntFloat(100, 113, args[0]);
			break;
		case FuId.CONVERT_TO_BASE64_STRING:
			this.include("base64");
			this.write("base64.b64encode(");
			args[0].accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[1], args[2]);
			this.write(").decode(\"utf8\")");
			break;
		case FuId.U_T_F8_GET_BYTE_COUNT:
			this.write("len(");
			this.writePostfix(args[0], ".encode(\"utf8\"))");
			break;
		case FuId.U_T_F8_GET_BYTES_ALLOC:
			this.writePostfix(args[0], ".encode(\"utf8\")");
			break;
		case FuId.U_T_F8_GET_BYTES_COPY:
			this.write("fubytes = ");
			args[0].accept(this, FuPriority.PRIMARY);
			this.writeLine(".encode(\"utf8\")");
			args[1].accept(this, FuPriority.PRIMARY);
			this.writeChar(91);
			args[2].accept(this, FuPriority.ARGUMENT);
			this.writeChar(58);
			this.startAdd(args[2]);
			this.writeLine("len(fubytes)] = fubytes");
			break;
		case FuId.U_T_F8_GET_STRING:
			args[0].accept(this, FuPriority.PRIMARY);
			this.#writeSlice(args[1], args[2]);
			this.write(".decode(\"utf8\")");
			break;
		case FuId.ENVIRONMENT_GET_ENVIRONMENT_VARIABLE:
			this.include("os");
			this.writeCall("os.getenv", args[0]);
			break;
		case FuId.DATE_TIME_OFFSET_UTC_NOW_TO_UNIX_TIME_MILLISECONDS:
			this.#timeNs = true;
			if (parent > FuPriority.MUL)
				this.writeChar(40);
			this.write("time_ns() // 1000000");
			if (parent > FuPriority.MUL)
				this.writeChar(41);
			break;
		case FuId.REGEX_COMPILE:
			this.write("re.compile(");
			args[0].accept(this, FuPriority.ARGUMENT);
			this.#writePyRegexOptions(args);
			this.writeChar(41);
			break;
		case FuId.REGEX_ESCAPE:
			this.include("re");
			this.writeCall("re.escape", args[0]);
			break;
		case FuId.REGEX_IS_MATCH_STR:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.#writeRegexSearch(args);
			this.write(" is not None");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.REGEX_IS_MATCH_REGEX:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			this.writeMethodCall(obj, "search", args[0]);
			this.write(" is not None");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.MATCH_FIND_STR:
		case FuId.MATCH_FIND_REGEX:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			obj.accept(this, FuPriority.EQUALITY);
			this.write(" is not None");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.MATCH_GET_CAPTURE:
			this.writeMethodCall(obj, "group", args[0]);
			break;
		case FuId.JSON_ELEMENT_PARSE:
			this.include("json");
			this.writeCall("json.loads", args[0]);
			break;
		case FuId.JSON_ELEMENT_IS_OBJECT:
			this.#writeJsonElementIs(obj, "dict");
			break;
		case FuId.JSON_ELEMENT_IS_ARRAY:
			this.#writeJsonElementIs(obj, "list");
			break;
		case FuId.JSON_ELEMENT_IS_STRING:
			this.#writeJsonElementIs(obj, "str");
			break;
		case FuId.JSON_ELEMENT_IS_NUMBER:
			this.#writeJsonElementIs(obj, "float");
			break;
		case FuId.JSON_ELEMENT_IS_BOOLEAN:
			this.#writeJsonElementIs(obj, "bool");
			break;
		case FuId.JSON_ELEMENT_IS_NULL:
			if (parent > FuPriority.EQUALITY)
				this.writeChar(40);
			obj.accept(this, FuPriority.EQUALITY);
			this.write(" is None");
			if (parent > FuPriority.EQUALITY)
				this.writeChar(41);
			break;
		case FuId.JSON_ELEMENT_GET_OBJECT:
		case FuId.JSON_ELEMENT_GET_ARRAY:
		case FuId.JSON_ELEMENT_GET_STRING:
		case FuId.JSON_ELEMENT_GET_DOUBLE:
		case FuId.JSON_ELEMENT_GET_BOOLEAN:
			obj.accept(this, parent);
			break;
		case FuId.MATH_METHOD:
		case FuId.MATH_IS_FINITE:
		case FuId.MATH_IS_NA_N:
		case FuId.MATH_LOG2:
		case FuId.MATH_SQRT:
			this.include("math");
			this.write("math.");
			this.writeLowercase(method.name);
			this.writeInParentheses(args);
			break;
		case FuId.MATH_ABS:
			this.writeCall("abs", args[0]);
			break;
		case FuId.MATH_CEILING:
			this.include("math");
			this.writeCall("math.ceil", args[0]);
			break;
		case FuId.MATH_CLAMP:
			this.write("min(max(");
			this.writeClampAsMinMax(args);
			break;
		case FuId.MATH_FUSED_MULTIPLY_ADD:
			this.include("math");
			this.writeCall("math.fma", args[0], args[1], args[2]);
			break;
		case FuId.MATH_IS_INFINITY:
			this.include("math");
			this.writeCall("math.isinf", args[0]);
			break;
		case FuId.MATH_MAX:
			this.writeCall("max", args[0], args[1]);
			break;
		case FuId.MATH_MIN:
			this.writeCall("min", args[0], args[1]);
			break;
		case FuId.MATH_ROUND:
			this.writeCall("round", args[0]);
			break;
		case FuId.MATH_TRUNCATE:
			this.include("math");
			this.writeCall("math.trunc", args[0]);
			break;
		default:
			this.notSupported(obj, method.name);
			break;
		}
	}

	writeResource(name, length)
	{
		this.write("_FuResource.");
		this.writeResourceName(name);
	}

	visitPreCall(call)
	{
		switch (call.method.symbol.id) {
		case FuId.MATCH_FIND_STR:
			call.method.left.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			this.#writeRegexSearch(call.arguments_);
			this.writeNewLine();
			return true;
		case FuId.MATCH_FIND_REGEX:
			call.method.left.accept(this, FuPriority.ASSIGN);
			this.write(" = ");
			this.writeMethodCall(call.arguments_[1], "search", call.arguments_[0]);
			this.writeNewLine();
			return true;
		default:
			return false;
		}
	}

	startTemporaryVar(type)
	{
	}

	writeTryParseStatement(call, onParsed, onFailure)
	{
		this.write("try");
		this.openChild();
		call.method.left.accept(this, FuPriority.ASSIGN);
		this.write(" = ");
		this.write(call.method.symbol.id == FuId.FLOAT_TRY_PARSE || call.method.symbol.id == FuId.DOUBLE_TRY_PARSE ? "float" : "int");
		this.writeInParentheses(call.arguments_);
		this.writeNewLine();
		if (onParsed != null)
			this.flattenBlock(onParsed);
		this.closeChild();
		this.write("except ValueError");
		this.openChild();
		this.writeTryParseFailure(call, onFailure);
		this.closeChild();
	}

	hasInitCode(def)
	{
		return def.type instanceof FuArrayStorageType || (def.type.isFinal() ? !(def.value instanceof FuLiteralNull) : def.value != null);
	}

	visitExpr(statement)
	{
		if (this.tryWriteTryParse(statement, null, null))
			return;
		let def;
		if (!((def = statement) instanceof FuVar) || this.hasInitCode(def)) {
			this.writeTemporaries(statement);
			super.visitExpr(statement);
		}
	}

	startLine()
	{
		super.startLine();
		this.#childPass = false;
	}

	openChild()
	{
		this.writeCharLine(58);
		this.indent++;
		this.#childPass = true;
	}

	closeChild()
	{
		if (this.#childPass)
			this.writeLine("pass");
		this.indent--;
	}

	visitLambdaExpr(expr)
	{
		throw new Error();
	}

	writeAssertCast(expr)
	{
		let def = expr.right;
		this.writeTypeAndName(def);
		this.write(" = ");
		expr.left.accept(this, FuPriority.ARGUMENT);
		this.writeNewLine();
	}

	writeAssert(statement)
	{
		this.write("assert ");
		statement.cond.accept(this, FuPriority.ARGUMENT);
		if (statement.message != null) {
			this.write(", ");
			statement.message.accept(this, FuPriority.ARGUMENT);
		}
		this.writeNewLine();
	}

	visitBreak(statement)
	{
		this.writeLine(statement.loopOrSwitch instanceof FuSwitch ? "raise _CiBreak()" : "break");
	}

	getIfNot()
	{
		return "if not ";
	}

	#writeInclusiveLimit(limit, increment, incrementString)
	{
		let literal;
		if ((literal = limit) instanceof FuLiteralLong)
			this.visitLiteralLong(literal.value + BigInt(increment), FuPriority.ARGUMENT);
		else {
			limit.accept(this, FuPriority.ADD);
			this.write(incrementString);
		}
	}

	writeForRange(indVar, cond, rangeStep)
	{
		this.write("range(");
		if (rangeStep != 1 || !indVar.value.isLiteralZero()) {
			indVar.value.accept(this, FuPriority.ARGUMENT);
			this.write(", ");
		}
		switch (cond.op) {
		case FuToken.LESS:
		case FuToken.GREATER:
			cond.right.accept(this, FuPriority.ARGUMENT);
			break;
		case FuToken.LESS_OR_EQUAL:
			this.#writeInclusiveLimit(cond.right, 1, " + 1");
			break;
		case FuToken.GREATER_OR_EQUAL:
			this.#writeInclusiveLimit(cond.right, -1, " - 1");
			break;
		default:
			throw new Error();
		}
		if (rangeStep != 1) {
			this.write(", ");
			this.visitLiteralLong(rangeStep, FuPriority.ARGUMENT);
		}
		this.writeChar(41);
	}

	visitForeach(statement)
	{
		this.write("for ");
		this.writeName(statement.getVar());
		let klass = statement.collection.type;
		if (klass.class.typeParameterCount == 2) {
			this.write(", ");
			this.writeName(statement.getValueVar());
			this.write(" in ");
			if (klass.class.id == FuId.SORTED_DICTIONARY_CLASS) {
				this.write("sorted(");
				this.writePostfix(statement.collection, ".items())");
			}
			else
				this.writePostfix(statement.collection, ".items()");
		}
		else {
			this.write(" in ");
			if (klass.class.id == FuId.SORTED_SET_CLASS)
				this.writeCall("sorted", statement.collection);
			else
				statement.collection.accept(this, FuPriority.ARGUMENT);
		}
		this.writeChild(statement.body);
	}

	writeElseIf()
	{
		this.write("el");
	}

	visitLock(statement)
	{
		this.visitXcrement(statement.lock, false, true);
		this.write("with ");
		statement.lock.accept(this, FuPriority.ARGUMENT);
		this.openChild();
		this.visitXcrement(statement.lock, true, true);
		statement.body.acceptStatement(this);
		this.closeChild();
	}

	writeResultVar()
	{
		this.write("result");
	}

	#writePyCaseValue(value)
	{
		let symbol;
		let klass;
		let when1;
		if ((symbol = value) instanceof FuSymbolReference && (klass = symbol.symbol) instanceof FuClass) {
			this.writeName(klass);
			this.write("()");
		}
		else if (value instanceof FuVar) {
			const def = value;
			this.writeName(def.type.asClassType().class);
			this.write("() as ");
			this.#writeNameNotKeyword(def.name);
		}
		else if ((when1 = value) instanceof FuBinaryExpr && when1.op == FuToken.WHEN) {
			this.#writePyCaseValue(when1.left);
			this.write(" if ");
			when1.right.accept(this, FuPriority.ARGUMENT);
		}
		else
			value.accept(this, FuPriority.OR);
	}

	#writePyCaseBody(statement, body)
	{
		this.openChild();
		this.visitXcrement(statement.value, true, true);
		this.writeFirstStatements(body, FuSwitch.lengthWithoutTrailingBreak(body));
		this.closeChild();
	}

	visitSwitch(statement)
	{
		let earlyBreak = statement.cases.some(kase => FuSwitch.hasEarlyBreak(kase.body)) || FuSwitch.hasEarlyBreak(statement.defaultBody);
		if (earlyBreak) {
			this.#switchBreak = true;
			this.write("try");
			this.openChild();
		}
		this.visitXcrement(statement.value, false, true);
		this.write("match ");
		statement.value.accept(this, FuPriority.ARGUMENT);
		this.openChild();
		for (const kase of statement.cases) {
			let op = "case ";
			for (const caseValue of kase.values) {
				this.write(op);
				this.#writePyCaseValue(caseValue);
				op = " | ";
			}
			this.#writePyCaseBody(statement, kase.body);
		}
		if (statement.hasDefault()) {
			this.write("case _");
			this.#writePyCaseBody(statement, statement.defaultBody);
		}
		this.closeChild();
		if (earlyBreak) {
			this.closeChild();
			this.write("except _CiBreak");
			this.openChild();
			this.closeChild();
		}
	}

	visitThrow(statement)
	{
		if (statement.message != null)
			this.visitXcrement(statement.message, false, true);
		this.write("raise ");
		this.writeThrowArgument(statement);
		this.writeNewLine();
	}

	#writePyClass(type)
	{
		this.writeNewLine();
		this.write("class ");
		this.writeName(type);
	}

	visitEnumValue(konst, previous)
	{
		this.writeUppercaseWithUnderscores(konst.name);
		this.write(" = ");
		this.visitLiteralLong(BigInt(konst.value.intValue()), FuPriority.ARGUMENT);
		this.writeNewLine();
		this.writeDoc(konst.documentation);
	}

	writeEnum(enu)
	{
		this.#writePyClass(enu);
		this.include("enum");
		this.write(enu instanceof FuEnumFlags ? "(enum.Flag)" : "(enum.Enum)");
		this.openChild();
		this.writeDoc(enu.documentation);
		enu.acceptValues(this);
		this.closeChild();
		this.writtenTypes.add(enu);
	}

	writeConst(konst)
	{
		if (konst.visibility != FuVisibility.PRIVATE || konst.type instanceof FuArrayStorageType) {
			this.writeNewLine();
			this.writeName(konst);
			this.write(" = ");
			konst.value.accept(this, FuPriority.ARGUMENT);
			this.writeNewLine();
			this.writeDoc(konst.documentation);
		}
	}

	writeField(field)
	{
		this.writeTypeAndName(field);
		this.writeNewLine();
	}

	writeMethod(method)
	{
		this.writeNewLine();
		switch (method.callType) {
		case FuCallType.STATIC:
			this.writeLine("@staticmethod");
			break;
		case FuCallType.ABSTRACT:
			this.include("abc");
			this.writeLine("@abc.abstractmethod");
			break;
		default:
			break;
		}
		this.write("def ");
		this.writeName(method);
		if (method.callType == FuCallType.STATIC)
			this.writeParameters(method, method.id != FuId.MAIN);
		else {
			this.write("(self");
			this.writeRemainingParameters(method, false, true);
		}
		this.write(" -> ");
		if (method.type.id == FuId.VOID_TYPE)
			this.write("None");
		else
			this.#writeTypeAnnotation(method.type);
		this.currentMethod = method;
		this.openChild();
		this.#writePyDoc(method);
		if (method.body != null)
			method.body.acceptStatement(this);
		this.closeChild();
		this.currentMethod = null;
	}

	#inheritsConstructor(klass)
	{
		let baseClass;
		while ((baseClass = klass.parent) instanceof FuClass) {
			if (this.needsConstructor(baseClass))
				return true;
			klass = baseClass;
		}
		return false;
	}

	writeInitField(field)
	{
		if (this.hasInitCode(field)) {
			this.write("self.");
			this.writeName(field);
			this.writeVarInit(field);
			this.writeNewLine();
			this.writeInitCode(field);
		}
	}

	writeClass(klass, program)
	{
		if (!this.writeBaseClass(klass, program))
			return;
		this.writtenTypes.delete(klass);
		this.#writePyClass(klass);
		let baseClass;
		if ((baseClass = klass.parent) instanceof FuClass) {
			this.writeChar(40);
			this.writeName(baseClass);
			this.writeChar(41);
		}
		else if (klass.callType == FuCallType.ABSTRACT) {
			this.include("abc");
			this.write("(abc.ABC)");
		}
		this.openChild();
		this.writeDoc(klass.documentation);
		if (this.needsConstructor(klass)) {
			this.writeNewLine();
			this.write("def __init__(self)");
			this.openChild();
			if (klass.constructor_ != null)
				this.writeDoc(klass.constructor_.documentation);
			if (this.#inheritsConstructor(klass)) {
				this.writeName(klass.parent);
				this.writeLine(".__init__(self)");
			}
			this.writeConstructorBody(klass);
			this.closeChild();
		}
		this.writeMembers(klass, true);
		this.closeChild();
		this.writtenTypes.add(klass);
	}

	#writeResourceByte(b)
	{
		this.write(`\\x${b.toString(16).padStart(2, "0")}`);
	}

	#writeResources(resources)
	{
		if (Object.keys(resources).length == 0)
			return;
		this.writeNewLine();
		this.write("class _FuResource");
		this.openChild();
		for (const [name, content] of Object.entries(resources).sort((a, b) => a[0].localeCompare(b[0]))) {
			this.writeResourceName(name);
			this.writeLine(" = (");
			this.indent++;
			this.write("b\"");
			let i = 0;
			for (const b of content) {
				if (i > 0 && (i & 15) == 0) {
					this.writeCharLine(34);
					this.write("b\"");
				}
				this.#writeResourceByte(b);
				i++;
			}
			this.writeLine("\" )");
			this.indent--;
		}
		this.closeChild();
	}

	#writeMain(main)
	{
		this.writeNewLine();
		this.writeLine("if __name__ == \"__main__\":");
		this.writeChar(9);
		if (main.type.id == FuId.INT_TYPE)
			this.write("sys.exit(");
		this.writeName(main.parent);
		this.write(".main(");
		if (main.parameters.count() == 1)
			this.write("sys.argv[1:]");
		if (main.type.id == FuId.INT_TYPE)
			this.writeChar(41);
		this.writeCharLine(41);
	}

	writeProgram(program, outputFile, namespace)
	{
		this.writtenTypes.clear();
		this.writtenTypes.add(program.system.exceptionClass);
		this.#timeNs = false;
		this.#switchBreak = false;
		this.openStringWriter();
		this.writeTypes(program);
		this.createFile(null, outputFile);
		this.writeTopLevelNatives(program);
		if (program.main != null && (program.main.type.id == FuId.INT_TYPE || program.main.parameters.count() == 1))
			this.include("sys");
		this.writeIncludes("import ", "");
		if (this.#timeNs)
			this.writeLine("from time import time_ns");
		if (this.#switchBreak) {
			this.writeNewLine();
			this.writeLine("class _CiBreak(Exception): pass");
		}
		this.closeStringWriter();
		this.#writeResources(program.resources);
		if (program.main != null)
			this.#writeMain(program.main);
		this.closeFile();
	}
}

class StringWriter
{
	#buf = "";

	write(s)
	{
		this.#buf += s;
	}

	clear()
	{
		this.#buf = "";
	}

	toString()
	{
		return this.#buf;
	}
}
