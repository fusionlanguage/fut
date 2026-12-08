// Generated automatically with "fut". Do not edit.
#nullable enable
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
namespace Fusion
{

	public abstract class FuParserHost
	{

		internal FuProgram Program = null!;

		protected SortedDictionary<string, List<byte>> GetResources() => this.Program.Resources;

		public abstract void ReportError(string filename, int line, int startUtf16Column, int endUtf16Column, string message);

		public void ReportStatementError(FuStatement statement, string message)
		{
			int line = this.Program.GetLine(statement.Loc);
			int column = statement.Loc - this.Program.LineLocs[line];
			FuSourceFile file = this.Program.GetSourceFile(line);
			ReportError(file.Filename, line - file.Line, column, column + statement.GetLocLength(), message);
		}
	}

	public enum FuToken
	{
		EndOfFile,
		Id,
		LiteralLong,
		LiteralHex,
		LiteralDouble,
		LiteralChar,
		LiteralString,
		InterpolatedString,
		Semicolon,
		Dot,
		Comma,
		LeftParenthesis,
		RightParenthesis,
		LeftBracket,
		RightBracket,
		LeftBrace,
		RightBrace,
		Plus,
		Minus,
		Asterisk,
		Slash,
		Mod,
		And,
		Or,
		Xor,
		Tilde,
		ShiftLeft,
		ShiftRight,
		Equal,
		NotEqual,
		Less,
		LessOrEqual,
		Greater,
		GreaterOrEqual,
		RightAngle,
		CondAnd,
		CondOr,
		ExclamationMark,
		Hash,
		Assign,
		AddAssign,
		SubAssign,
		MulAssign,
		DivAssign,
		ModAssign,
		AndAssign,
		OrAssign,
		XorAssign,
		ShiftLeftAssign,
		ShiftRightAssign,
		Increment,
		Decrement,
		QuestionMark,
		Colon,
		FatArrow,
		DocRegular,
		DocBullet,
		DocBlank,
		Abstract,
		Assert,
		Break,
		Case,
		Class,
		Const,
		Continue,
		Default,
		Do,
		Else,
		Enum,
		False,
		For,
		Foreach,
		If,
		In,
		Internal,
		Is,
		Lock_,
		Native,
		New,
		Null,
		Override,
		Protected,
		Public,
		Resource,
		Return,
		Sealed,
		Static,
		Switch,
		Throw,
		Throws,
		True,
		Virtual,
		Void,
		When,
		While,
		EndOfLine,
		PreUnknown,
		PreIf,
		PreElIf,
		PreElse,
		PreEndIf
	}

	enum FuPreState
	{
		NotYet,
		Already,
		AlreadyElse
	}

	public abstract class FuLexer
	{

		protected byte[] Input = null!;

		int InputLength;

		int NextOffset;

		protected int CharOffset;

		int NextChar;

		protected FuParserHost Host = null!;

		protected int Loc = 0;

		protected int TokenLoc;

		protected int LexemeOffset;

		protected FuToken CurrentToken;

		protected long LongValue;

		protected string StringValue = null!;

		readonly HashSet<string> PreSymbols = new HashSet<string>();

		bool AtLineStart = true;

		bool LineMode = false;

		bool SkippingUnmet = false;

		protected bool ParsingTypeArg = false;

		protected bool ParsingNative = false;

		readonly Stack<bool> PreElseStack = new Stack<bool>();

		public void SetHost(FuParserHost host)
		{
			this.Host = host;
		}

		public void AddPreSymbol(string symbol)
		{
			this.PreSymbols.Add(symbol);
		}

		protected void Open(string filename, byte[] input, int inputLength)
		{
			this.Input = input;
			this.InputLength = inputLength;
			this.NextOffset = 0;
			this.Host.Program.SourceFiles.Add(new FuSourceFile());
			this.Host.Program.SourceFiles[^1].Filename = filename;
			this.Host.Program.SourceFiles[^1].Line = this.Host.Program.LineLocs.Count;
			this.Host.Program.LineLocs.Add(this.Loc);
			FillNextChar();
			if (this.NextChar == 0xfeff)
				FillNextChar();
			NextToken();
		}

		protected void ReportError(string message)
		{
			FuSourceFile file = this.Host.Program.SourceFiles[^1];
			int line = this.Host.Program.LineLocs.Count - file.Line - 1;
			int lineLoc = this.Host.Program.LineLocs[^1];
			this.Host.ReportError(file.Filename, line, this.TokenLoc - lineLoc, this.Loc - lineLoc, message);
		}

		int ReadByte()
		{
			if (this.NextOffset >= this.InputLength)
				return -1;
			return this.Input[this.NextOffset++];
		}

		const int ReplacementChar = 0xfffd;

		int ReadContinuationByte(int hi)
		{
			int b = ReadByte();
			if (hi != 0xfffd) {
				if (b >= 0x80 && b <= 0xbf)
					return (hi << 6) + b - 0x80;
				ReportError("Invalid UTF-8");
			}
			return 0xfffd;
		}

		void FillNextChar()
		{
			this.CharOffset = this.NextOffset;
			int b = ReadByte();
			if (b >= 0x80) {
				if (b < 0xc2 || b > 0xf4) {
					ReportError("Invalid UTF-8");
					b = 0xfffd;
				}
				else if (b < 0xe0)
					b = ReadContinuationByte(b - 0xc0);
				else if (b < 0xf0) {
					b = ReadContinuationByte(b - 0xe0);
					b = ReadContinuationByte(b);
				}
				else {
					b = ReadContinuationByte(b - 0xf0);
					b = ReadContinuationByte(b);
					b = ReadContinuationByte(b);
				}
			}
			this.NextChar = b;
		}

		protected int PeekChar() => this.NextChar;

		internal static bool IsLetterOrDigit(int c)
		{
			if (c >= 'a' && c <= 'z')
				return true;
			if (c >= 'A' && c <= 'Z')
				return true;
			if (c >= '0' && c <= '9')
				return true;
			return c == '_';
		}

		protected int ReadChar()
		{
			int c = this.NextChar;
			switch (c) {
			case '\t':
			case ' ':
				this.Loc++;
				break;
			case '\n':
				this.Host.Program.LineLocs.Add(this.Loc);
				this.AtLineStart = true;
				break;
			default:
				this.Loc += c < 0x10000 ? 1 : 2;
				this.AtLineStart = false;
				break;
			}
			FillNextChar();
			return c;
		}

		bool EatChar(int c)
		{
			if (PeekChar() == c) {
				ReadChar();
				return true;
			}
			return false;
		}

		void SkipWhitespace()
		{
			while (PeekChar() == '\t' || PeekChar() == ' ' || PeekChar() == '\r')
				ReadChar();
		}

		FuToken ReadIntegerLiteral(int bits)
		{
			bool invalidDigit = false;
			bool tooBig = false;
			bool needDigit = true;
			for (long i = 0;; ReadChar()) {
				int c = PeekChar();
				if (c >= '0' && c <= '9')
					c -= '0';
				else if (c >= 'A' && c <= 'Z')
					c -= 55;
				else if (c >= 'a' && c <= 'z')
					c -= 87;
				else if (c == '_') {
					needDigit = true;
					continue;
				}
				else {
					this.LongValue = i;
					if (invalidDigit || needDigit)
						ReportError("Invalid integer");
					else if (tooBig)
						ReportError("Integer too big");
					return FuToken.LiteralHex;
				}
				if (c >= 1 << bits)
					invalidDigit = true;
				else if (i >> (64 - bits) != 0)
					tooBig = true;
				else
					i = (i << bits) + c;
				needDigit = false;
			}
		}

		FuToken ReadFloatLiteral(bool needDigit)
		{
			bool underscoreE = false;
			bool exponent = false;
			for (;;) {
				int c = PeekChar();
				switch (c) {
				case '0':
				case '1':
				case '2':
				case '3':
				case '4':
				case '5':
				case '6':
				case '7':
				case '8':
				case '9':
					ReadChar();
					needDigit = false;
					break;
				case 'E':
				case 'e':
					if (exponent) {
						ReportError("Invalid floating-point number");
						return FuToken.LiteralDouble;
					}
					if (needDigit)
						underscoreE = true;
					ReadChar();
					c = PeekChar();
					if (c == '+' || c == '-')
						ReadChar();
					exponent = true;
					needDigit = true;
					break;
				case '_':
					ReadChar();
					needDigit = true;
					break;
				default:
					if (underscoreE || needDigit || (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z'))
						ReportError("Invalid floating-point number");
					return FuToken.LiteralDouble;
				}
			}
		}

		FuToken ReadNumberLiteral(long i)
		{
			bool leadingZero = false;
			bool tooBig = false;
			for (bool needDigit = false;; ReadChar()) {
				int c = PeekChar();
				switch (c) {
				case '0':
				case '1':
				case '2':
				case '3':
				case '4':
				case '5':
				case '6':
				case '7':
				case '8':
				case '9':
					c -= '0';
					break;
				case '.':
					ReadChar();
					return ReadFloatLiteral(true);
				case 'e':
				case 'E':
					return ReadFloatLiteral(needDigit);
				case '_':
					needDigit = true;
					continue;
				default:
					this.LongValue = i;
					if (leadingZero)
						ReportError("Leading zeros are not permitted, octal numbers must begin with 0o");
					if (needDigit || (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z'))
						ReportError("Invalid integer");
					else if (tooBig)
						ReportError("Integer too big");
					return FuToken.LiteralLong;
				}
				if (i == 0)
					leadingZero = true;
				if (i > (c < 8 ? 922337203685477580 : 922337203685477579))
					tooBig = true;
				else
					i = 10 * i + c;
				needDigit = false;
			}
		}

		internal static int GetEscapedChar(int c)
		{
			switch (c) {
			case '"':
				return '"';
			case '\'':
				return '\'';
			case '\\':
				return '\\';
			case 'n':
				return '\n';
			case 'r':
				return '\r';
			case 't':
				return '\t';
			default:
				return -1;
			}
		}

		int ReadCharLiteral()
		{
			int c = ReadChar();
			if (c < 32) {
				ReportError("Invalid character in literal");
				return 0xfffd;
			}
			if (c != '\\')
				return c;
			c = GetEscapedChar(ReadChar());
			if (c < 0) {
				ReportError("Unknown escape sequence");
				return 0xfffd;
			}
			return c;
		}

		protected FuToken ReadString(bool interpolated)
		{
			for (int offset = this.CharOffset;;) {
				switch (PeekChar()) {
				case -1:
					ReportError("Unterminated string literal");
					return FuToken.EndOfFile;
				case '\n':
					ReportError("Unterminated string literal");
					this.StringValue = "";
					return FuToken.LiteralString;
				case '"':
					{
						int endOffset = this.CharOffset;
						ReadChar();
						this.StringValue = Encoding.UTF8.GetString(this.Input, offset, endOffset - offset);
						if (interpolated)
							this.StringValue = this.StringValue.Replace("{{", "{").Replace("}}", "}");
					}
					return FuToken.LiteralString;
				case '{':
					if (interpolated) {
						int endOffset = this.CharOffset;
						ReadChar();
						if (EatChar('{'))
							break;
						this.StringValue = Encoding.UTF8.GetString(this.Input, offset, endOffset - offset).Replace("{{", "{").Replace("}}", "}");
						return FuToken.InterpolatedString;
					}
					ReadChar();
					break;
				case '}':
					ReadChar();
					if (interpolated && !EatChar('}'))
						ReportError("'}' must be escaped by doubling");
					break;
				default:
					ReadCharLiteral();
					break;
				}
			}
		}

		bool EndWord(int c) => EatChar(c) && !IsLetterOrDigit(PeekChar());

		protected string GetLexeme() => Encoding.UTF8.GetString(this.Input, this.LexemeOffset, this.CharOffset - this.LexemeOffset);

		FuToken ReadPreToken()
		{
			for (;;) {
				bool atLineStart = this.AtLineStart;
				this.TokenLoc = this.Loc;
				this.LexemeOffset = this.CharOffset;
				int c = ReadChar();
				switch (c) {
				case -1:
					return FuToken.EndOfFile;
				case '\t':
				case '\r':
				case ' ':
					break;
				case '\n':
					if (this.LineMode)
						return FuToken.EndOfLine;
					break;
				case '#':
					if (!atLineStart)
						return FuToken.Hash;
					switch (PeekChar()) {
					case 'i':
						ReadChar();
						return EndWord('f') ? FuToken.PreIf : FuToken.PreUnknown;
					case 'e':
						ReadChar();
						switch (PeekChar()) {
						case 'l':
							ReadChar();
							switch (PeekChar()) {
							case 'i':
								ReadChar();
								return EndWord('f') ? FuToken.PreElIf : FuToken.PreUnknown;
							case 's':
								ReadChar();
								return EndWord('e') ? FuToken.PreElse : FuToken.PreUnknown;
							default:
								return FuToken.PreUnknown;
							}
						case 'n':
							ReadChar();
							return EatChar('d') && EatChar('i') && EndWord('f') ? FuToken.PreEndIf : FuToken.PreUnknown;
						default:
							return FuToken.PreUnknown;
						}
					default:
						return FuToken.PreUnknown;
					}
				case ';':
					return FuToken.Semicolon;
				case '.':
					if (PeekChar() == '.')
						ReportError("Range types have been removed - replace with byte/sbyte/short/ushort/int/uint");
					return FuToken.Dot;
				case ',':
					return FuToken.Comma;
				case '(':
					return FuToken.LeftParenthesis;
				case ')':
					return FuToken.RightParenthesis;
				case '[':
					return FuToken.LeftBracket;
				case ']':
					return FuToken.RightBracket;
				case '{':
					return FuToken.LeftBrace;
				case '}':
					return FuToken.RightBrace;
				case '~':
					return FuToken.Tilde;
				case '?':
					return FuToken.QuestionMark;
				case ':':
					return FuToken.Colon;
				case '+':
					if (EatChar('+'))
						return FuToken.Increment;
					if (EatChar('='))
						return FuToken.AddAssign;
					return FuToken.Plus;
				case '-':
					if (EatChar('-'))
						return FuToken.Decrement;
					if (EatChar('='))
						return FuToken.SubAssign;
					return FuToken.Minus;
				case '*':
					if (EatChar('='))
						return FuToken.MulAssign;
					return FuToken.Asterisk;
				case '/':
					if (EatChar('/')) {
						c = ReadChar();
						if (c == '/' && !this.SkippingUnmet && !this.ParsingNative) {
							SkipWhitespace();
							switch (PeekChar()) {
							case '\n':
								return FuToken.DocBlank;
							case '*':
								ReadChar();
								SkipWhitespace();
								return FuToken.DocBullet;
							default:
								return FuToken.DocRegular;
							}
						}
						while (c != '\n' && c >= 0)
							c = ReadChar();
						if (c == '\n' && this.LineMode)
							return FuToken.EndOfLine;
						break;
					}
					if (EatChar('*')) {
						int startLine = this.Host.Program.LineLocs.Count;
						do {
							c = ReadChar();
							if (c < 0) {
								ReportError($"Unterminated multi-line comment, started in line {startLine}");
								return FuToken.EndOfFile;
							}
						}
						while (c != '*' || PeekChar() != '/');
						ReadChar();
						break;
					}
					if (EatChar('='))
						return FuToken.DivAssign;
					return FuToken.Slash;
				case '%':
					if (EatChar('='))
						return FuToken.ModAssign;
					return FuToken.Mod;
				case '&':
					if (EatChar('&'))
						return FuToken.CondAnd;
					if (EatChar('='))
						return FuToken.AndAssign;
					return FuToken.And;
				case '|':
					if (EatChar('|'))
						return FuToken.CondOr;
					if (EatChar('='))
						return FuToken.OrAssign;
					return FuToken.Or;
				case '^':
					if (EatChar('='))
						return FuToken.XorAssign;
					return FuToken.Xor;
				case '=':
					if (EatChar('='))
						return FuToken.Equal;
					if (EatChar('>'))
						return FuToken.FatArrow;
					return FuToken.Assign;
				case '!':
					if (EatChar('='))
						return FuToken.NotEqual;
					return FuToken.ExclamationMark;
				case '<':
					if (EatChar('<')) {
						if (EatChar('='))
							return FuToken.ShiftLeftAssign;
						return FuToken.ShiftLeft;
					}
					if (EatChar('='))
						return FuToken.LessOrEqual;
					return FuToken.Less;
				case '>':
					if (this.ParsingTypeArg)
						return FuToken.RightAngle;
					if (EatChar('>')) {
						if (EatChar('='))
							return FuToken.ShiftRightAssign;
						return FuToken.ShiftRight;
					}
					if (EatChar('='))
						return FuToken.GreaterOrEqual;
					return FuToken.Greater;
				case '\'':
					if (PeekChar() == '\'') {
						ReportError("Empty character literal");
						this.LongValue = 0;
					}
					else
						this.LongValue = ReadCharLiteral();
					if (!EatChar('\''))
						ReportError("Unterminated character literal");
					return FuToken.LiteralChar;
				case '"':
					return ReadString(false);
				case '$':
					if (this.SkippingUnmet || this.ParsingNative)
						return FuToken.InterpolatedString;
					if (EatChar('"'))
						return ReadString(true);
					ReportError("Expected interpolated string");
					break;
				case '0':
					switch (PeekChar()) {
					case 'B':
					case 'b':
						ReadChar();
						return ReadIntegerLiteral(1);
					case 'O':
					case 'o':
						ReadChar();
						return ReadIntegerLiteral(3);
					case 'X':
					case 'x':
						ReadChar();
						return ReadIntegerLiteral(4);
					default:
						return ReadNumberLiteral(0);
					}
				case '1':
				case '2':
				case '3':
				case '4':
				case '5':
				case '6':
				case '7':
				case '8':
				case '9':
					return ReadNumberLiteral(c - '0');
				default:
					if (!IsLetterOrDigit(c)) {
						ReportError("Invalid character");
						continue;
					}
					while (IsLetterOrDigit(PeekChar()))
						ReadChar();
					this.StringValue = GetLexeme();
					switch (this.StringValue) {
					case "abstract":
						return FuToken.Abstract;
					case "assert":
						return FuToken.Assert;
					case "break":
						return FuToken.Break;
					case "case":
						return FuToken.Case;
					case "class":
						return FuToken.Class;
					case "const":
						return FuToken.Const;
					case "continue":
						return FuToken.Continue;
					case "default":
						return FuToken.Default;
					case "do":
						return FuToken.Do;
					case "else":
						return FuToken.Else;
					case "enum":
						return FuToken.Enum;
					case "false":
						return FuToken.False;
					case "for":
						return FuToken.For;
					case "foreach":
						return FuToken.Foreach;
					case "if":
						return FuToken.If;
					case "in":
						return FuToken.In;
					case "internal":
						return FuToken.Internal;
					case "is":
						return FuToken.Is;
					case "lock":
						return FuToken.Lock_;
					case "native":
						return FuToken.Native;
					case "new":
						return FuToken.New;
					case "null":
						return FuToken.Null;
					case "override":
						return FuToken.Override;
					case "protected":
						return FuToken.Protected;
					case "public":
						return FuToken.Public;
					case "resource":
						return FuToken.Resource;
					case "return":
						return FuToken.Return;
					case "sealed":
						return FuToken.Sealed;
					case "static":
						return FuToken.Static;
					case "switch":
						return FuToken.Switch;
					case "throw":
						return FuToken.Throw;
					case "throws":
						return FuToken.Throws;
					case "true":
						return FuToken.True;
					case "virtual":
						return FuToken.Virtual;
					case "void":
						return FuToken.Void;
					case "when":
						return FuToken.When;
					case "while":
						return FuToken.While;
					default:
						return FuToken.Id;
					}
				}
			}
		}

		void NextPreToken()
		{
			this.CurrentToken = ReadPreToken();
		}

		protected bool See(FuToken token) => this.CurrentToken == token;

		internal static string TokenToString(FuToken token)
		{
			switch (token) {
			case FuToken.EndOfFile:
				return "end-of-file";
			case FuToken.Id:
				return "identifier";
			case FuToken.LiteralLong:
				return "integer constant";
			case FuToken.LiteralDouble:
				return "floating-point constant";
			case FuToken.LiteralChar:
				return "character constant";
			case FuToken.LiteralString:
				return "string constant";
			case FuToken.InterpolatedString:
				return "interpolated string";
			case FuToken.Semicolon:
				return "';'";
			case FuToken.Dot:
				return "'.'";
			case FuToken.Comma:
				return "','";
			case FuToken.LeftParenthesis:
				return "'('";
			case FuToken.RightParenthesis:
				return "')'";
			case FuToken.LeftBracket:
				return "'['";
			case FuToken.RightBracket:
				return "']'";
			case FuToken.LeftBrace:
				return "'{'";
			case FuToken.RightBrace:
				return "'}'";
			case FuToken.Plus:
				return "'+'";
			case FuToken.Minus:
				return "'-'";
			case FuToken.Asterisk:
				return "'*'";
			case FuToken.Slash:
				return "'/'";
			case FuToken.Mod:
				return "'%'";
			case FuToken.And:
				return "'&'";
			case FuToken.Or:
				return "'|'";
			case FuToken.Xor:
				return "'^'";
			case FuToken.Tilde:
				return "'~'";
			case FuToken.ShiftLeft:
				return "'<<'";
			case FuToken.ShiftRight:
				return "'>>'";
			case FuToken.Equal:
				return "'=='";
			case FuToken.NotEqual:
				return "'!='";
			case FuToken.Less:
				return "'<'";
			case FuToken.LessOrEqual:
				return "'<='";
			case FuToken.Greater:
				return "'>'";
			case FuToken.GreaterOrEqual:
				return "'>='";
			case FuToken.RightAngle:
				return "'>'";
			case FuToken.CondAnd:
				return "'&&'";
			case FuToken.CondOr:
				return "'||'";
			case FuToken.ExclamationMark:
				return "'!'";
			case FuToken.Hash:
				return "'#'";
			case FuToken.Assign:
				return "'='";
			case FuToken.AddAssign:
				return "'+='";
			case FuToken.SubAssign:
				return "'-='";
			case FuToken.MulAssign:
				return "'*='";
			case FuToken.DivAssign:
				return "'/='";
			case FuToken.ModAssign:
				return "'%='";
			case FuToken.AndAssign:
				return "'&='";
			case FuToken.OrAssign:
				return "'|='";
			case FuToken.XorAssign:
				return "'^='";
			case FuToken.ShiftLeftAssign:
				return "'<<='";
			case FuToken.ShiftRightAssign:
				return "'>>='";
			case FuToken.Increment:
				return "'++'";
			case FuToken.Decrement:
				return "'--'";
			case FuToken.QuestionMark:
				return "'?'";
			case FuToken.Colon:
				return "':'";
			case FuToken.FatArrow:
				return "'=>'";
			case FuToken.DocRegular:
			case FuToken.DocBullet:
			case FuToken.DocBlank:
				return "'///'";
			case FuToken.Abstract:
				return "'abstract'";
			case FuToken.Assert:
				return "'assert'";
			case FuToken.Break:
				return "'break'";
			case FuToken.Case:
				return "'case'";
			case FuToken.Class:
				return "'class'";
			case FuToken.Const:
				return "'const'";
			case FuToken.Continue:
				return "'continue'";
			case FuToken.Default:
				return "'default'";
			case FuToken.Do:
				return "'do'";
			case FuToken.Else:
				return "'else'";
			case FuToken.Enum:
				return "'enum'";
			case FuToken.False:
				return "'false'";
			case FuToken.For:
				return "'for'";
			case FuToken.Foreach:
				return "'foreach'";
			case FuToken.If:
				return "'if'";
			case FuToken.In:
				return "'in'";
			case FuToken.Internal:
				return "'internal'";
			case FuToken.Is:
				return "'is'";
			case FuToken.Lock_:
				return "'lock'";
			case FuToken.Native:
				return "'native'";
			case FuToken.New:
				return "'new'";
			case FuToken.Null:
				return "'null'";
			case FuToken.Override:
				return "'override'";
			case FuToken.Protected:
				return "'protected'";
			case FuToken.Public:
				return "'public'";
			case FuToken.Resource:
				return "'resource'";
			case FuToken.Return:
				return "'return'";
			case FuToken.Sealed:
				return "'sealed'";
			case FuToken.Static:
				return "'static'";
			case FuToken.Switch:
				return "'switch'";
			case FuToken.Throw:
				return "'throw'";
			case FuToken.Throws:
				return "'throws'";
			case FuToken.True:
				return "'true'";
			case FuToken.Virtual:
				return "'virtual'";
			case FuToken.Void:
				return "'void'";
			case FuToken.When:
				return "'when'";
			case FuToken.While:
				return "'while'";
			case FuToken.EndOfLine:
				return "end-of-line";
			case FuToken.PreUnknown:
				return "unknown preprocessor directive";
			case FuToken.PreIf:
				return "'#if'";
			case FuToken.PreElIf:
				return "'#elif'";
			case FuToken.PreElse:
				return "'#else'";
			case FuToken.PreEndIf:
				return "'#endif'";
			default:
				throw new NotImplementedException();
			}
		}

		protected bool Check(FuToken expected)
		{
			if (See(expected))
				return true;
			ReportError($"Expected {TokenToString(expected)}, got {TokenToString(this.CurrentToken)}");
			return false;
		}

		bool EatPre(FuToken token)
		{
			if (See(token)) {
				NextPreToken();
				return true;
			}
			return false;
		}

		bool ParsePrePrimary()
		{
			if (EatPre(FuToken.ExclamationMark))
				return !ParsePrePrimary();
			if (EatPre(FuToken.LeftParenthesis)) {
				bool result = ParsePreOr();
				Check(FuToken.RightParenthesis);
				NextPreToken();
				return result;
			}
			if (See(FuToken.Id)) {
				bool result = this.PreSymbols.Contains(this.StringValue);
				NextPreToken();
				return result;
			}
			if (EatPre(FuToken.False))
				return false;
			if (EatPre(FuToken.True))
				return true;
			ReportError("Invalid preprocessor expression");
			return false;
		}

		bool ParsePreEquality()
		{
			bool result = ParsePrePrimary();
			for (;;) {
				if (EatPre(FuToken.Equal))
					result = result == ParsePrePrimary();
				else if (EatPre(FuToken.NotEqual))
					result ^= ParsePrePrimary();
				else
					return result;
			}
		}

		bool ParsePreAnd()
		{
			bool result = ParsePreEquality();
			while (EatPre(FuToken.CondAnd))
				result &= ParsePreEquality();
			return result;
		}

		bool ParsePreOr()
		{
			bool result = ParsePreAnd();
			while (EatPre(FuToken.CondOr))
				result |= ParsePreAnd();
			return result;
		}

		bool ParsePreExpr()
		{
			this.LineMode = true;
			NextPreToken();
			bool result = ParsePreOr();
			Check(FuToken.EndOfLine);
			this.LineMode = false;
			return result;
		}

		void ExpectEndOfLine(string directive)
		{
			this.LineMode = true;
			FuToken token = ReadPreToken();
			if (token != FuToken.EndOfLine && token != FuToken.EndOfFile)
				ReportError($"Unexpected characters after '{directive}'");
			this.LineMode = false;
		}

		bool PopPreElse(string directive)
		{
			if (this.PreElseStack.Count == 0) {
				ReportError($"'{directive}' with no matching '#if'");
				return false;
			}
			if (this.PreElseStack.Pop() && directive != "#endif")
				ReportError($"'{directive}' after '#else'");
			return true;
		}

		void SkipUnmet(FuPreState state)
		{
			this.SkippingUnmet = true;
			for (;;) {
				switch (ReadPreToken()) {
				case FuToken.EndOfFile:
					ReportError("Expected '#endif', got end-of-file");
					return;
				case FuToken.PreIf:
					ParsePreExpr();
					SkipUnmet(FuPreState.Already);
					break;
				case FuToken.PreElIf:
					if (state == FuPreState.AlreadyElse)
						ReportError("'#elif' after '#else'");
					if (ParsePreExpr() && state == FuPreState.NotYet) {
						this.PreElseStack.Push(false);
						return;
					}
					break;
				case FuToken.PreElse:
					if (state == FuPreState.AlreadyElse)
						ReportError("'#else' after '#else'");
					ExpectEndOfLine("#else");
					if (state == FuPreState.NotYet) {
						this.PreElseStack.Push(true);
						return;
					}
					state = FuPreState.AlreadyElse;
					break;
				case FuToken.PreEndIf:
					ExpectEndOfLine("#endif");
					return;
				default:
					break;
				}
			}
		}

		FuToken ReadToken()
		{
			for (;;) {
				this.SkippingUnmet = false;
				FuToken token = ReadPreToken();
				bool matched;
				switch (token) {
				case FuToken.EndOfFile:
					if (this.PreElseStack.Count != 0)
						ReportError("Expected '#endif', got end-of-file");
					return FuToken.EndOfFile;
				case FuToken.PreIf:
					if (ParsePreExpr())
						this.PreElseStack.Push(false);
					else
						SkipUnmet(FuPreState.NotYet);
					break;
				case FuToken.PreElIf:
					matched = PopPreElse("#elif");
					ParsePreExpr();
					if (matched)
						SkipUnmet(FuPreState.Already);
					break;
				case FuToken.PreElse:
					matched = PopPreElse("#else");
					ExpectEndOfLine("#else");
					if (matched)
						SkipUnmet(FuPreState.AlreadyElse);
					break;
				case FuToken.PreEndIf:
					PopPreElse("#endif");
					ExpectEndOfLine("#endif");
					break;
				default:
					return token;
				}
			}
		}

		protected FuToken NextToken()
		{
			FuToken token = this.CurrentToken;
			this.CurrentToken = ReadToken();
			return token;
		}

		protected bool Eat(FuToken token)
		{
			if (See(token)) {
				NextToken();
				return true;
			}
			return false;
		}

		protected bool Expect(FuToken expected)
		{
			bool found = Check(expected);
			NextToken();
			return found;
		}

		protected void ExpectOrSkip(FuToken expected)
		{
			if (Check(expected))
				NextToken();
			else {
				do
					NextToken();
				while (!See(FuToken.EndOfFile) && !Eat(expected));
			}
		}
	}

	public enum FuVisibility
	{
		Private,
		Internal,
		Protected,
		Public,
		NumericElementType,
		FinalValueType
	}

	public enum FuCallType
	{
		Static,
		Normal,
		Abstract,
		Virtual,
		Override,
		Sealed
	}

	public enum FuPriority
	{
		Statement,
		Argument,
		Assign,
		Select,
		SelectCond,
		CondOr,
		CondAnd,
		Or,
		Xor,
		And,
		Equality,
		Rel,
		Shift,
		Add,
		Mul,
		Primary
	}

	public enum FuId
	{
		None,
		VoidType,
		NullType,
		BasePtr,
		TypeParam0,
		TypeParam0NotFinal,
		TypeParam0Predicate,
		TypeParam1,
		SByteRange,
		ByteRange,
		ShortRange,
		UShortRange,
		IntType,
		NIntType,
		LongType,
		FloatType,
		DoubleType,
		FloatIntType,
		FloatingType,
		NumericType,
		BoolType,
		StringClass,
		StringPtrType,
		StringStorageType,
		MainArgsType,
		ArrayPtrClass,
		ArrayStorageClass,
		ExceptionClass,
		ListClass,
		QueueClass,
		StackClass,
		PriorityQueueClass,
		HashSetClass,
		SortedSetClass,
		DictionaryClass,
		SortedDictionaryClass,
		OrderedDictionaryClass,
		TextWriterClass,
		StringWriterClass,
		RegexOptionsEnum,
		RegexClass,
		MatchClass,
		JsonElementClass,
		LockClass,
		StringLength,
		ArrayLength,
		ConsoleError,
		ConsoleOut,
		Main,
		ClassToString,
		MatchStart,
		MatchEnd,
		MatchLength,
		MatchValue,
		MathNaN,
		MathNegativeInfinity,
		MathPositiveInfinity,
		EnumFromInt,
		EnumHasFlag,
		EnumToInt,
		IntTryParse,
		NIntTryParse,
		LongTryParse,
		FloatTryParse,
		DoubleTryParse,
		StringContains,
		StringEndsWith,
		StringIndexOf,
		StringLastIndexOf,
		StringReplace,
		StringStartsWith,
		StringSubstring,
		StringToLower,
		StringToUpper,
		ArrayBinarySearchAll,
		ArrayBinarySearchPart,
		ArrayContains,
		ArrayCopyTo,
		ArrayFillAll,
		ArrayFillPart,
		ArraySortAll,
		ArraySortPart,
		ListAdd,
		ListAddRange,
		ListAll,
		ListAny,
		ListClear,
		ListContains,
		ListCopyTo,
		ListCount,
		ListIndexOf,
		ListInsert,
		ListLast,
		ListRemoveAt,
		ListRemoveRange,
		ListSortAll,
		ListSortPart,
		QueueClear,
		QueueCount,
		QueueDequeue,
		QueueEnqueue,
		QueuePeek,
		StackClear,
		StackCount,
		StackPeek,
		StackPush,
		StackPop,
		PriorityQueueClear,
		PriorityQueueCount,
		PriorityQueueDequeue,
		PriorityQueueEnqueue,
		PriorityQueuePeek,
		HashSetAdd,
		HashSetClear,
		HashSetContains,
		HashSetCount,
		HashSetRemove,
		SortedSetAdd,
		SortedSetClear,
		SortedSetContains,
		SortedSetCount,
		SortedSetRemove,
		DictionaryAdd,
		DictionaryClear,
		DictionaryContainsKey,
		DictionaryCount,
		DictionaryRemove,
		SortedDictionaryClear,
		SortedDictionaryContainsKey,
		SortedDictionaryCount,
		SortedDictionaryRemove,
		OrderedDictionaryClear,
		OrderedDictionaryContainsKey,
		OrderedDictionaryCount,
		OrderedDictionaryRemove,
		TextWriterFlush,
		TextWriterWrite,
		TextWriterWriteChar,
		TextWriterWriteCodePoint,
		TextWriterWriteLine,
		ConsoleReadLine,
		ConsoleWrite,
		ConsoleWriteLine,
		StringWriterClear,
		StringWriterToString,
		BitConverterInt32BitsToSingle,
		BitConverterInt64BitsToDouble,
		BitConverterSingleToInt32Bits,
		BitConverterDoubleToInt64Bits,
		ConvertToBase64String,
		UTF8GetByteCount,
		UTF8GetBytesAlloc,
		UTF8GetBytesCopy,
		UTF8GetString,
		EnvironmentGetEnvironmentVariable,
		DateTimeOffsetUtcNowToUnixTimeMilliseconds,
		RegexCompile,
		RegexEscape,
		RegexIsMatchStr,
		RegexIsMatchRegex,
		MatchFindStr,
		MatchFindRegex,
		MatchGetCapture,
		JsonElementParse,
		JsonElementIsObject,
		JsonElementIsArray,
		JsonElementIsString,
		JsonElementIsNumber,
		JsonElementIsBoolean,
		JsonElementIsNull,
		JsonElementGetObject,
		JsonElementGetArray,
		JsonElementGetString,
		JsonElementGetDouble,
		JsonElementGetBoolean,
		MathMethod,
		MathAbs,
		MathCeiling,
		MathClamp,
		MathFusedMultiplyAdd,
		MathIsFinite,
		MathIsInfinity,
		MathIsNaN,
		MathLog2,
		MathMax,
		MathMin,
		MathRound,
		MathSqrt,
		MathTruncate
	}

	public abstract class FuDocInline
	{
	}

	public class FuDocText : FuDocInline
	{

		internal string Text = null!;

		public override string ToString() => this.Text;
	}

	public class FuDocCode : FuDocInline
	{

		internal string Text = null!;

		public override string ToString() => $"`{this.Text}`";
	}

	public class FuDocLine : FuDocInline
	{

		public override string ToString() => "\n";
	}

	public abstract class FuDocBlock
	{
	}

	public class FuDocPara : FuDocBlock
	{

		internal readonly List<FuDocInline> Children = new List<FuDocInline>();

		public override string ToString()
		{
			StringWriter w = new StringWriter();
			foreach (FuDocInline inline in this.Children)
				w.Write(inline);
			return w.ToString();
		}
	}

	public class FuDocList : FuDocBlock
	{

		internal readonly List<FuDocPara> Items = new List<FuDocPara>();

		public override string ToString()
		{
			StringWriter w = new StringWriter();
			foreach (FuDocPara item in this.Items) {
				w.Write("* ");
				w.Write(item);
				w.Write('\n');
			}
			return w.ToString();
		}
	}

	public class FuCodeDoc
	{

		internal readonly FuDocPara Summary = new FuDocPara();

		internal readonly List<FuDocBlock> Details = new List<FuDocBlock>();

		public override string ToString()
		{
			StringWriter w = new StringWriter();
			w.Write(this.Summary);
			foreach (FuDocBlock block in this.Details) {
				w.Write("\n\n");
				w.Write(block);
			}
			return w.ToString();
		}
	}

	public abstract class FuVisitor
	{

		protected void VisitOptionalStatement(FuStatement? statement)
		{
			if (statement != null)
				statement!.AcceptStatement(this);
		}

		internal abstract void VisitConst(FuConst statement);

		internal abstract void VisitExpr(FuExpr statement);

		internal abstract void VisitBlock(FuBlock statement);

		internal abstract void VisitAssert(FuAssert statement);

		internal abstract void VisitBreak(FuBreak statement);

		internal abstract void VisitContinue(FuContinue statement);

		internal abstract void VisitDoWhile(FuDoWhile statement);

		internal abstract void VisitFor(FuFor statement);

		internal abstract void VisitForeach(FuForeach statement);

		internal abstract void VisitIf(FuIf statement);

		internal abstract void VisitLock(FuLock statement);

		internal abstract void VisitNative(FuNative statement);

		internal abstract void VisitReturn(FuReturn statement);

		internal abstract void VisitSwitch(FuSwitch statement);

		internal abstract void VisitThrow(FuThrow statement);

		internal abstract void VisitWhile(FuWhile statement);

		internal abstract void VisitEnumValue(FuConst konst, FuConst? previous);

		internal abstract void VisitLiteralNull();

		internal abstract void VisitLiteralFalse();

		internal abstract void VisitLiteralTrue();

		internal abstract void VisitLiteralLong(long value, FuPriority parent);

		internal abstract void VisitLiteralHex(long value);

		internal abstract void VisitLiteralChar(int value);

		internal abstract void VisitLiteralDouble(double value);

		internal abstract void VisitLiteralString(string value);

		internal abstract void VisitAggregateInitializer(FuAggregateInitializer expr);

		internal abstract void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent);

		internal abstract void VisitSymbolReference(FuSymbolReference expr, FuPriority parent);

		internal abstract void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent);

		internal abstract void VisitPostfixExpr(FuPostfixExpr expr, FuPriority parent);

		internal abstract void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent);

		internal abstract void VisitSelectExpr(FuSelectExpr expr, FuPriority parent);

		internal abstract void VisitCallExpr(FuCallExpr expr, FuPriority parent);

		internal abstract void VisitLambdaExpr(FuLambdaExpr expr);

		internal abstract void VisitVar(FuVar expr);
	}

	public abstract class FuStatement
	{

		internal int Loc = 0;

		public virtual int GetLocLength() => 0;

		public abstract bool CompletesNormally();

		public abstract void AcceptStatement(FuVisitor visitor);
	}

	public abstract class FuExpr : FuStatement
	{

		internal FuType? Type;

		public override bool CompletesNormally() => true;

		public override string ToString()
		{
			throw new NotImplementedException();
		}

		public virtual bool HasSideEffect() => false;

		public virtual bool IsIndexing() => false;

		public virtual bool IsLiteralZero() => false;

		public virtual int IntValue()
		{
			throw new NotImplementedException();
		}

		public virtual bool IsConst(bool varIsConst) => false;

		public virtual void Accept(FuVisitor visitor, FuPriority parent)
		{
			throw new NotImplementedException();
		}

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitExpr(this);
		}

		public virtual bool IsLocalReference() => false;

		public virtual bool IsReferenceTo(FuSymbol symbol) => false;

		public virtual bool IsSimple() => false;

		public virtual bool IsNewString(bool substringOffset) => false;

		public virtual bool IsUnique() => false;

		public virtual void SetShared()
		{
		}
	}

	public abstract class FuName : FuExpr
	{

		internal string Name = "";

		public override int GetLocLength() => this.Name.Length;

		public abstract FuSymbol? GetSymbol();
	}

	public abstract class FuSymbol : FuName
	{

		internal FuId Id = FuId.None;

		internal FuSymbol? Next;

		internal FuScope? Parent;

		internal FuCodeDoc? Documentation = null;

		public override FuSymbol? GetSymbol() => this;

		public override string ToString() => this.Name;

		public virtual string GetHover() => this.Name;
	}

	public abstract class FuScope : FuSymbol
	{

		protected readonly Dictionary<string, FuSymbol> Dict = new Dictionary<string, FuSymbol>();

		internal FuSymbol? First = null;

		internal FuSymbol? Last = null;

		public int Count() => this.Dict.Count;

		public bool Contains(FuSymbol symbol) => this.Dict.ContainsKey(symbol.Name);

		public FuSymbol? TryLookup(string name, bool global)
		{
			for (FuScope? scope = this; scope != null && (global || !(scope is FuProgram || scope is FuSystem)); scope = scope!.Parent) {
				if (scope!.Dict.ContainsKey(name))
					return scope!.Dict[name];
			}
			return null;
		}

		protected void AddToList(FuSymbol symbol)
		{
			symbol.Next = null;
			symbol.Parent = this;
			if (this.First == null)
				this.First = symbol;
			else
				this.Last!.Next = symbol;
			this.Last = symbol;
		}

		public void Add(FuSymbol symbol)
		{
			this.Dict[symbol.Name] = symbol;
			AddToList(symbol);
		}

		public bool Encloses(FuSymbol symbol)
		{
			for (FuScope? scope = symbol.Parent; scope != null; scope = scope!.Parent) {
				if (scope == this)
					return true;
			}
			return false;
		}
	}

	public class FuAggregateInitializer : FuExpr
	{

		internal readonly List<FuExpr> Items = new List<FuExpr>();

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitAggregateInitializer(this);
		}
	}

	public abstract class FuLiteral : FuExpr
	{

		public override bool IsConst(bool varIsConst) => true;

		public override bool IsSimple() => true;

		public abstract bool IsDefaultValue();
	}

	class FuLiteralNull : FuLiteral
	{

		public override int GetLocLength() => 4;

		public override bool IsDefaultValue() => true;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralNull();
		}

		public override bool IsUnique() => true;

		public override string ToString() => "null";
	}

	class FuLiteralFalse : FuLiteral
	{

		public override int GetLocLength() => 5;

		public override bool IsDefaultValue() => true;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralFalse();
		}

		public override string ToString() => "false";
	}

	class FuLiteralTrue : FuLiteral
	{

		public override int GetLocLength() => 4;

		public override bool IsDefaultValue() => false;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralTrue();
		}

		public override string ToString() => "true";
	}

	class FuLiteralLong : FuLiteral
	{

		internal long Value;

		public override bool IsLiteralZero() => this.Value == 0;

		public override int IntValue() => (int) this.Value;

		public override bool IsDefaultValue() => this.Value == 0;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralLong(this.Value, parent);
		}

		public override string ToString() => $"{this.Value}";
	}

	class FuLiteralHex : FuLiteralLong
	{

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralHex(this.Value);
		}

		public override string ToString() => $"0x{this.Value:x}";
	}

	class FuLiteralChar : FuLiteralLong
	{

		public static FuLiteralChar New(int value, int loc) => new FuLiteralChar { Loc = loc, Type = FuRangeType.New(value, value), Value = value };

		public override int GetLocLength() => this.Value >= 0x10000 || this.Value == '\n' || this.Value == '\r' || this.Value == '\t' || this.Value == '\\' || this.Value == '\'' ? 4 : 3;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralChar((int) this.Value);
		}

		public override string ToString()
		{
			int c = (int) this.Value;
			switch (c) {
			case '\n':
				return "'\\n'";
			case '\r':
				return "'\\r'";
			case '\t':
				return "'\\t'";
			case '\\':
				return "'\\\\'";
			case '\'':
				return "'\\''";
			default:
				return $"'{char.ConvertFromUtf32(c)}'";
			}
		}
	}

	class FuLiteralDouble : FuLiteral
	{

		internal double Value;

		public override bool IsDefaultValue() => this.Value == 0 && 1.0 / this.Value > 0;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralDouble(this.Value);
		}

		public override string ToString() => $"{this.Value}";
	}

	class FuLiteralString : FuLiteral
	{

		internal string Value = null!;

		public override bool IsDefaultValue() => false;

		public override int GetLocLength() => this.Value.Length + 2;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLiteralString(this.Value);
		}

		public override string ToString() => $"\"{this.Value}\"";

		public int GetAsciiLength()
		{
			int length = 0;
			bool escaped = false;
			foreach (int c in this.Value) {
				if (c < 0 || c > 127)
					return -1;
				if (!escaped && c == '\\')
					escaped = true;
				else {
					length++;
					escaped = false;
				}
			}
			return length;
		}

		public int GetAsciiAt(int i)
		{
			bool escaped = false;
			foreach (int c in this.Value) {
				if (c < 0 || c > 127)
					return -1;
				if (!escaped && c == '\\')
					escaped = true;
				else if (i == 0)
					return escaped ? FuLexer.GetEscapedChar(c) : c;
				else {
					i--;
					escaped = false;
				}
			}
			return -1;
		}

		public int GetOneAscii()
		{
			switch (this.Value.Length) {
			case 1:
				int c = this.Value[0];
				return c >= 0 && c <= 127 ? c : -1;
			case 2:
				return this.Value[0] == '\\' ? FuLexer.GetEscapedChar(this.Value[1]) : -1;
			default:
				return -1;
			}
		}
	}

	public class FuInterpolatedPart
	{

		internal string Prefix = null!;

		internal FuExpr Argument = null!;

		internal FuExpr? WidthExpr;

		internal int Width;

		internal int Format;

		internal int Precision;
	}

	public class FuInterpolatedString : FuExpr
	{

		internal readonly List<FuInterpolatedPart> Parts = new List<FuInterpolatedPart>();

		internal string Suffix = null!;

		public void AddPart(string prefix, FuExpr arg, FuExpr? widthExpr = null, int format = ' ', int precision = -1)
		{
			this.Parts.Add(new FuInterpolatedPart());
			FuInterpolatedPart part = this.Parts[^1];
			part.Prefix = prefix;
			part.Argument = arg;
			part.WidthExpr = widthExpr;
			part.Format = format;
			part.Precision = precision;
		}

		public override int GetLocLength() => 2;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitInterpolatedString(this, parent);
		}

		public override bool IsNewString(bool substringOffset) => true;

		public bool IsToString(int format)
		{
			return this.Suffix.Length == 0 && this.Parts.Count == 1 && this.Parts[0].Prefix.Length == 0 && this.Parts[0].WidthExpr == null && (this.Parts[0].Format | 0x20) == format;
		}

		public override string ToString()
		{
			StringWriter result = new StringWriter();
			result.Write("$\"");
			foreach (FuInterpolatedPart part in this.Parts) {
				result.Write(part.Prefix.Replace("{", "{{").Replace("}", "}}"));
				result.Write('{');
				result.Write(part.Argument);
				if (part.WidthExpr != null) {
					result.Write(',');
					result.Write(part.WidthExpr);
				}
				if (part.Format != ' ') {
					result.Write(':');
					result.Write((char) part.Format);
					if (part.Precision >= 0)
						result.Write(part.Precision);
				}
				result.Write('}');
			}
			result.Write(this.Suffix.Replace("{", "{{").Replace("}", "}}"));
			result.Write('"');
			return result.ToString();
		}
	}

	class FuImplicitEnumValue : FuExpr
	{

		internal int Value;

		public override int IntValue() => this.Value;
	}

	public class FuSymbolReference : FuName
	{

		internal FuExpr? Left = null;

		internal FuSymbol? Symbol;

		public override int IntValue()
		{
			FuConst konst = (FuConst) this.Symbol!;
			return konst.Value!.IntValue();
		}

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitSymbolReference(this, parent);
		}

		public override bool IsLocalReference() => this.Left == null;

		public override bool IsReferenceTo(FuSymbol symbol) => this.Symbol == symbol;

		public override bool IsSimple() => this.Left == null || this.Left!.IsLocalReference();

		public override bool IsConst(bool varIsConst) => this.Symbol!.IsConst(varIsConst) && (this.Left == null || this.Left!.IsConst(varIsConst));

		public override bool IsNewString(bool substringOffset) => this.Symbol!.Id == FuId.MatchValue;

		public override void SetShared()
		{
			if (this.Symbol is FuNamedValue varOrField && varOrField.Type is FuDynamicPtrType dynamic)
				dynamic.Unique = false;
		}

		public override FuSymbol? GetSymbol() => this.Symbol;

		public override string ToString() => this.Left != null ? $"{this.Left}.{this.Name}" : this.Name;
	}

	public abstract class FuUnaryExpr : FuExpr
	{

		internal FuToken Op;

		internal FuExpr? Inner;

		public override int GetLocLength()
		{
			switch (this.Op) {
			case FuToken.Increment:
			case FuToken.Decrement:
				return 2;
			case FuToken.Minus:
			case FuToken.Tilde:
			case FuToken.ExclamationMark:
			case FuToken.Hash:
			case FuToken.QuestionMark:
				return 1;
			case FuToken.New:
				return 3;
			case FuToken.Resource:
				return 8;
			default:
				throw new NotImplementedException();
			}
		}
	}

	public class FuPrefixExpr : FuUnaryExpr
	{

		public override int IntValue()
		{
			Debug.Assert(this.Op == FuToken.Tilde);
			return ~this.Inner!.IntValue();
		}

		public override bool HasSideEffect() => this.Op == FuToken.Increment || this.Op == FuToken.Decrement;

		public override bool IsConst(bool varIsConst) => (this.Op == FuToken.Minus || this.Op == FuToken.Tilde || this.Op == FuToken.ExclamationMark || this.Op == FuToken.Resource) && this.Inner!.IsConst(varIsConst);

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitPrefixExpr(this, parent);
		}

		public override bool IsUnique() => this.Op == FuToken.New && !(this.Inner is FuAggregateInitializer);
	}

	public class FuPostfixExpr : FuUnaryExpr
	{

		public override bool HasSideEffect() => true;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitPostfixExpr(this, parent);
		}
	}

	public class FuBinaryExpr : FuExpr
	{

		internal FuExpr Left = null!;

		internal FuToken Op;

		internal FuExpr? Right;

		public override int GetLocLength()
		{
			switch (this.Op) {
			case FuToken.LeftBracket:
			case FuToken.LeftBrace:
			case FuToken.Plus:
			case FuToken.Minus:
			case FuToken.Asterisk:
			case FuToken.Slash:
			case FuToken.Mod:
			case FuToken.And:
			case FuToken.Or:
			case FuToken.Xor:
			case FuToken.Less:
			case FuToken.Greater:
			case FuToken.Assign:
				return 1;
			case FuToken.ShiftLeft:
			case FuToken.ShiftRight:
			case FuToken.Equal:
			case FuToken.NotEqual:
			case FuToken.LessOrEqual:
			case FuToken.GreaterOrEqual:
			case FuToken.CondAnd:
			case FuToken.CondOr:
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
			case FuToken.Is:
				return 2;
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				return 3;
			case FuToken.When:
				return 0;
			default:
				throw new NotImplementedException();
			}
		}

		public override bool IsIndexing() => this.Op == FuToken.LeftBracket;

		public override int IntValue()
		{
			switch (this.Op) {
			case FuToken.And:
				return this.Left.IntValue() & this.Right!.IntValue();
			case FuToken.Or:
				return this.Left.IntValue() | this.Right!.IntValue();
			case FuToken.Xor:
				return this.Left.IntValue() ^ this.Right!.IntValue();
			default:
				throw new NotImplementedException();
			}
		}

		public override bool IsConst(bool varIsConst) => this.Left.IsConst(varIsConst) && this.Right!.IsConst(varIsConst);

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitBinaryExpr(this, parent);
		}

		public override bool IsSimple() => this.Op == FuToken.LeftBracket && this.Left.IsLocalReference() && (this.Right!.IsConst(false) || this.Right!.IsLocalReference());

		public override bool IsNewString(bool substringOffset) => this.Op == FuToken.Plus && this.Type!.Id == FuId.StringStorageType;

		public bool IsRel()
		{
			switch (this.Op) {
			case FuToken.Equal:
			case FuToken.NotEqual:
			case FuToken.Less:
			case FuToken.LessOrEqual:
			case FuToken.Greater:
			case FuToken.GreaterOrEqual:
				return true;
			default:
				return false;
			}
		}

		public override bool HasSideEffect()
		{
			switch (this.Op) {
			case FuToken.Assign:
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				return true;
			default:
				return false;
			}
		}

		public string GetOpString()
		{
			switch (this.Op) {
			case FuToken.Plus:
				return "+";
			case FuToken.Minus:
				return "-";
			case FuToken.Asterisk:
				return "*";
			case FuToken.Slash:
				return "/";
			case FuToken.Mod:
				return "%";
			case FuToken.ShiftLeft:
				return "<<";
			case FuToken.ShiftRight:
				return ">>";
			case FuToken.Less:
				return "<";
			case FuToken.LessOrEqual:
				return "<=";
			case FuToken.Greater:
				return ">";
			case FuToken.GreaterOrEqual:
				return ">=";
			case FuToken.Equal:
				return "==";
			case FuToken.NotEqual:
				return "!=";
			case FuToken.And:
				return "&";
			case FuToken.Or:
				return "|";
			case FuToken.Xor:
				return "^";
			case FuToken.CondAnd:
				return "&&";
			case FuToken.CondOr:
				return "||";
			case FuToken.Assign:
				return "=";
			case FuToken.AddAssign:
				return "+=";
			case FuToken.SubAssign:
				return "-=";
			case FuToken.MulAssign:
				return "*=";
			case FuToken.DivAssign:
				return "/=";
			case FuToken.ModAssign:
				return "%=";
			case FuToken.ShiftLeftAssign:
				return "<<=";
			case FuToken.ShiftRightAssign:
				return ">>=";
			case FuToken.AndAssign:
				return "&=";
			case FuToken.OrAssign:
				return "|=";
			case FuToken.XorAssign:
				return "^=";
			default:
				throw new NotImplementedException();
			}
		}

		public override string ToString() => this.Op == FuToken.LeftBracket ? $"{this.Left}[{this.Right}]" : $"({this.Left} {GetOpString()} {this.Right})";
	}

	public class FuSelectExpr : FuExpr
	{

		internal FuExpr Cond = null!;

		internal FuExpr OnTrue = null!;

		internal FuExpr OnFalse = null!;

		public override int GetLocLength() => 1;

		public override bool IsConst(bool varIsConst) => this.Cond.IsConst(varIsConst) && this.OnTrue.IsConst(varIsConst) && this.OnFalse.IsConst(varIsConst);

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitSelectExpr(this, parent);
		}

		public override bool IsUnique() => this.OnTrue.IsUnique() && this.OnFalse.IsUnique();

		public override void SetShared()
		{
			this.OnTrue.SetShared();
			this.OnFalse.SetShared();
		}

		public override string ToString() => $"({this.Cond} ? {this.OnTrue} : {this.OnFalse})";
	}

	public class FuCallExpr : FuExpr
	{

		internal FuSymbolReference Method = null!;

		internal readonly List<FuExpr> Arguments = new List<FuExpr>();

		public override bool HasSideEffect() => true;

		public override bool IsConst(bool varIsConst)
		{
			FuMethod method = (FuMethod) this.Method.Symbol!;
			return method.IsPure() && this.Arguments.TrueForAll(arg => arg.IsConst(varIsConst));
		}

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitCallExpr(this, parent);
		}

		public override bool IsNewString(bool substringOffset) => this.Type!.Id == FuId.StringStorageType && this.Method.Symbol!.Id != FuId.ListLast && this.Method.Symbol!.Id != FuId.QueuePeek && this.Method.Symbol!.Id != FuId.StackPeek && (substringOffset || this.Method.Symbol!.Id != FuId.StringSubstring || this.Arguments.Count != 1);

		public override string ToString() => this.Method.Name;
	}

	class FuLambdaExpr : FuScope
	{

		internal FuExpr Body = null!;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitLambdaExpr(this);
		}
	}

	public abstract class FuCondCompletionStatement : FuScope
	{

		bool CompletesNormallyValue;

		public override bool CompletesNormally() => this.CompletesNormallyValue;

		public void SetCompletesNormally(bool value)
		{
			this.CompletesNormallyValue = value;
		}
	}

	public class FuBlock : FuCondCompletionStatement
	{

		internal readonly List<FuStatement> Statements = new List<FuStatement>();

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitBlock(this);
		}
	}

	public class FuAssert : FuStatement
	{

		internal FuExpr Cond = null!;

		internal FuExpr? Message = null;

		public override int GetLocLength() => 6;

		public override bool CompletesNormally() => !(this.Cond is FuLiteralFalse);

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitAssert(this);
		}
	}

	public abstract class FuLoop : FuCondCompletionStatement
	{

		internal FuExpr? Cond;

		internal FuStatement Body = null!;

		internal bool HasBreak = false;
	}

	class FuBreak : FuStatement
	{

		internal FuCondCompletionStatement LoopOrSwitch = null!;

		public override int GetLocLength() => 5;

		public override bool CompletesNormally() => false;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitBreak(this);
		}
	}

	class FuContinue : FuStatement
	{

		internal FuLoop Loop = null!;

		public override int GetLocLength() => 8;

		public override bool CompletesNormally() => false;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitContinue(this);
		}
	}

	class FuDoWhile : FuLoop
	{

		public override int GetLocLength() => 2;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitDoWhile(this);
		}
	}

	class FuFor : FuLoop
	{

		internal FuExpr? Init;

		internal FuExpr? Advance;

		internal bool IsRange = false;

		internal bool IsIndVarUsed;

		internal long RangeStep;

		public override int GetLocLength() => 3;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitFor(this);
		}
	}

	class FuForeach : FuLoop
	{

		internal FuExpr Collection = null!;

		public override int GetLocLength() => 7;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitForeach(this);
		}

		public FuVar GetVar()
		{
			FuVar result = (FuVar) this.First!;
			return result;
		}

		public FuVar GetValueVar() => this.GetVar().NextVar()!;
	}

	class FuIf : FuCondCompletionStatement
	{

		internal FuExpr Cond = null!;

		internal FuStatement OnTrue = null!;

		internal FuStatement? OnFalse;

		public override int GetLocLength() => 2;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitIf(this);
		}
	}

	class FuLock : FuStatement
	{

		internal FuExpr Lock = null!;

		internal FuStatement Body = null!;

		public override int GetLocLength() => 4;

		public override bool CompletesNormally() => this.Body.CompletesNormally();

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitLock(this);
		}
	}

	public class FuNative : FuSymbol
	{

		internal string Content = null!;

		public override int GetLocLength() => 6;

		public override bool CompletesNormally() => true;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitNative(this);
		}

		public FuMember? GetFollowingMember()
		{
			for (FuSymbol? symbol = this.Next; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMember member)
					return member;
			}
			return null;
		}
	}

	class FuReturn : FuScope
	{

		internal FuExpr? Value;

		public override int GetLocLength() => 6;

		public override bool CompletesNormally() => false;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitReturn(this);
		}
	}

	public class FuCase
	{

		internal readonly List<FuExpr> Values = new List<FuExpr>();

		internal readonly List<FuStatement> Body = new List<FuStatement>();
	}

	public class FuSwitch : FuCondCompletionStatement
	{

		internal FuExpr Value = null!;

		internal readonly List<FuCase> Cases = new List<FuCase>();

		internal readonly List<FuStatement> DefaultBody = new List<FuStatement>();

		public override int GetLocLength() => 6;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitSwitch(this);
		}

		public bool IsTypeMatching() => this.Value.Type is FuClassType klass && klass.Class.Id != FuId.StringClass;

		public bool HasWhen() => this.Cases.Exists(kase => kase.Values.Exists(value => value is FuBinaryExpr when1 && when1.Op == FuToken.When));

		public static int LengthWithoutTrailingBreak(List<FuStatement> body)
		{
			int length = body.Count;
			if (length > 0 && body[length - 1] is FuBreak)
				length--;
			return length;
		}

		public bool HasDefault() => LengthWithoutTrailingBreak(this.DefaultBody) > 0;

		static bool HasBreak(FuStatement statement)
		{
			switch (statement) {
			case FuBreak:
				return true;
			case FuIf ifStatement:
				return HasBreak(ifStatement.OnTrue) || (ifStatement.OnFalse != null && HasBreak(ifStatement.OnFalse!));
			case FuBlock block:
				return block.Statements.Exists(child => HasBreak(child));
			default:
				return false;
			}
		}

		public static bool HasEarlyBreak(List<FuStatement> body)
		{
			int length = LengthWithoutTrailingBreak(body);
			for (int i = 0; i < length; i++) {
				if (HasBreak(body[i]))
					return true;
			}
			return false;
		}

		static bool ListHasContinue(List<FuStatement> statements) => statements.Exists(statement => HasContinue(statement));

		static bool HasContinue(FuStatement statement)
		{
			switch (statement) {
			case FuContinue:
				return true;
			case FuIf ifStatement:
				return HasContinue(ifStatement.OnTrue) || (ifStatement.OnFalse != null && HasContinue(ifStatement.OnFalse!));
			case FuSwitch switchStatement:
				return switchStatement.Cases.Exists(kase => ListHasContinue(kase.Body)) || ListHasContinue(switchStatement.DefaultBody);
			case FuBlock block:
				return ListHasContinue(block.Statements);
			default:
				return false;
			}
		}

		public static bool HasEarlyBreakAndContinue(List<FuStatement> body) => HasEarlyBreak(body) && ListHasContinue(body);
	}

	public class FuThrow : FuStatement
	{

		internal FuSymbolReference Class = null!;

		internal FuExpr? Message;

		public override int GetLocLength() => 5;

		public override bool CompletesNormally() => false;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitThrow(this);
		}
	}

	class FuWhile : FuLoop
	{

		public override int GetLocLength() => 5;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitWhile(this);
		}
	}

	public class FuParameters : FuScope
	{
	}

	public class FuType : FuScope
	{

		internal bool Nullable = false;

		public virtual string GetArraySuffix() => "";

		public virtual bool IsAssignableFrom(FuType right) => this == right;

		public virtual bool EqualsType(FuType right) => this == right;

		public virtual bool IsArray() => false;

		public virtual bool IsFinal() => false;

		public virtual FuType GetBaseType() => this;

		public virtual FuType GetStorageType() => this;

		public FuClassType AsClassType()
		{
			FuClassType klass = (FuClassType) this;
			return klass;
		}
	}

	class FuNumericType : FuType
	{
	}

	class FuIntegerType : FuNumericType
	{

		public override bool IsAssignableFrom(FuType right) => right is FuIntegerType || right.Id == FuId.FloatIntType;
	}

	class FuRangeType : FuIntegerType
	{

		internal int Min;

		internal int Max;

		static void AddMinMaxValue(FuRangeType target, string name, int value)
		{
			FuRangeType type = target.Min == target.Max ? target : new FuRangeType { Min = value, Max = value };
			target.Add(new FuConst { Visibility = FuVisibility.Public, Name = name, Value = new FuLiteralLong { Type = type, Value = value }, VisitStatus = FuVisitStatus.Done });
		}

		public static FuRangeType New(int min, int max)
		{
			Debug.Assert(min <= max);
			FuRangeType result = new FuRangeType { Id = min >= 0 && max <= 255 ? FuId.ByteRange : min >= -128 && max <= 127 ? FuId.SByteRange : min >= -32768 && max <= 32767 ? FuId.ShortRange : min >= 0 && max <= 65535 ? FuId.UShortRange : FuId.IntType, Min = min, Max = max };
			AddMinMaxValue(result, "MinValue", min);
			AddMinMaxValue(result, "MaxValue", max);
			return result;
		}

		public override string ToString() => this.Min == this.Max ? $"{this.Min}" : $"({this.Min} .. {this.Max})";

		public override bool IsAssignableFrom(FuType right)
		{
			switch (right) {
			case FuRangeType range:
				return this.Min <= range.Max && this.Max >= range.Min;
			case FuIntegerType:
				return true;
			default:
				return right.Id == FuId.FloatIntType;
			}
		}

		public override bool EqualsType(FuType right) => right is FuRangeType that && this.Min == that.Min && this.Max == that.Max;

		public static int GetMask(int v)
		{
			v |= v >> 1;
			v |= v >> 2;
			v |= v >> 4;
			v |= v >> 8;
			v |= v >> 16;
			return v;
		}

		public int GetVariableBits() => GetMask(this.Min ^ this.Max);
	}

	class FuFloatingType : FuNumericType
	{

		public override bool IsAssignableFrom(FuType right) => right is FuNumericType;
	}

	public abstract class FuNamedValue : FuSymbol
	{

		internal FuExpr? TypeExpr;

		internal FuExpr? Value;

		public bool IsAssignableStorage() => this.Type is FuStorageType && !(this.Type is FuArrayStorageType) && this.Value != null && !(this.Value is FuSymbolReference) && !(this.Value is FuAggregateInitializer);

		internal void WriteTypeAndName(StringWriter w)
		{
			w.Write(this.Type);
			w.Write(' ');
			w.Write(this.Name);
		}
	}

	public abstract class FuMember : FuNamedValue
	{
		protected FuMember()
		{
		}

		internal FuVisibility Visibility;

		internal int StartLine;

		internal int StartColumn;

		internal int EndLine;

		internal int EndColumn;

		public abstract bool IsStatic();

		public override string GetHover() => $"{this.Type} {this.Name}";
	}

	public class FuVar : FuNamedValue
	{

		internal bool IsAssigned = false;

		public static FuVar New(FuType? type, string name, FuExpr? defaultValue = null) => new FuVar { Type = type, Name = name, Value = defaultValue };

		public override bool IsConst(bool varIsConst) => varIsConst;

		public override void Accept(FuVisitor visitor, FuPriority parent)
		{
			visitor.VisitVar(this);
		}

		public FuVar? NextVar()
		{
			FuVar def = (FuVar) this.Next!;
			return def;
		}

		public override string GetHover() => $"({(this.Parent is FuParameters ? "parameter" : "local variable")}) {this.Type} {this.Name}";
	}

	enum FuVisitStatus
	{
		NotYet,
		InProgress,
		Done
	}

	public class FuConst : FuMember
	{

		internal FuMethodBase? InMethod;

		internal int InMethodIndex = 0;

		internal FuVisitStatus VisitStatus;

		public override bool IsConst(bool VarIsConst) => true;

		public override void AcceptStatement(FuVisitor visitor)
		{
			visitor.VisitConst(this);
		}

		public override bool IsStatic() => true;

		public override string GetHover() => $"const {this.Type} {this.Name}";
	}

	public class FuField : FuMember
	{

		public override bool IsStatic() => false;

		public override string GetHover() => $"(field) {this.Type} {this.Name}";
	}

	class FuProperty : FuMember
	{

		public override bool IsStatic() => false;

		public override bool IsConst(bool varIsConst) => this.Id == FuId.StringLength || this.Id == FuId.ArrayLength;

		public static FuProperty New(FuType type, FuId id, string name) => new FuProperty { Visibility = FuVisibility.Public, Type = type, Id = id, Name = name };
	}

	class FuStaticProperty : FuMember
	{

		public override bool IsStatic() => true;

		public static FuStaticProperty New(FuType type, FuId id, string name) => new FuStaticProperty { Visibility = FuVisibility.Public, Type = type, Id = id, Name = name };
	}

	public class FuThrowsDeclaration : FuSymbolReference
	{

		internal FuCodeDoc? Documentation;
	}

	public class FuMethodBase : FuMember
	{

		internal readonly FuParameters Parameters = new FuParameters();

		internal readonly List<FuThrowsDeclaration> Throws = new List<FuThrowsDeclaration>();

		internal FuScope? Body;

		internal bool IsLive = false;

		internal readonly HashSet<FuMethod> Calls = new HashSet<FuMethod>();

		public override string GetHover() => "(constructor)";

		public override bool IsStatic() => false;

		public void AddThis(FuClass? klass, bool isMutator)
		{
			FuClassType type = isMutator ? new FuReadWriteClassType() : new FuClassType();
			type.Class = klass!;
			this.Parameters.Add(FuVar.New(type, "this"));
		}

		public bool IsMutator() => this.Parameters.First!.Type is FuReadWriteClassType;
	}

	public class FuMethod : FuMethodBase
	{

		internal FuCallType CallType;

		public static FuMethod New(FuClass? klass, FuVisibility visibility, FuCallType callType, FuType type, FuId id, string name, bool isMutator, FuVar? param0 = null, FuVar? param1 = null, FuVar? param2 = null, FuVar? param3 = null)
		{
			FuMethod result = new FuMethod { Visibility = visibility, CallType = callType, Type = type, Id = id, Name = name, IsLive = true };
			if (callType != FuCallType.Static)
				result.AddThis(klass, isMutator);
			if (param0 != null) {
				result.Parameters.Add(param0!);
				if (param1 != null) {
					result.Parameters.Add(param1!);
					if (param2 != null) {
						result.Parameters.Add(param2!);
						if (param3 != null)
							result.Parameters.Add(param3!);
					}
				}
			}
			return result;
		}

		public override bool IsStatic() => this.CallType == FuCallType.Static;

		public bool IsAbstractOrVirtual() => this.CallType == FuCallType.Abstract || this.CallType == FuCallType.Virtual;

		public bool IsAbstractVirtualOrOverride() => this.CallType == FuCallType.Abstract || this.CallType == FuCallType.Virtual || this.CallType == FuCallType.Override;

		internal static string CallTypeToString(FuCallType callType)
		{
			switch (callType) {
			case FuCallType.Static:
				return "static";
			case FuCallType.Abstract:
				return "abstract";
			case FuCallType.Virtual:
				return "virtual";
			case FuCallType.Override:
				return "override";
			case FuCallType.Sealed:
				return "sealed";
			default:
				throw new NotImplementedException();
			}
		}

		public FuVar? FirstParameter()
		{
			FuVar first = (FuVar) this.Parameters.First!;
			return IsStatic() ? first : first.NextVar();
		}

		public int GetParametersCount()
		{
			int c = this.Parameters.Count();
			return IsStatic() ? c : c - 1;
		}

		public FuMethod GetDeclaringMethod()
		{
			FuMethod method = this;
			while (method.CallType == FuCallType.Override) {
				FuMethod baseMethod = (FuMethod) method.Parent!.Parent!.TryLookup(method.Name, false)!;
				method = baseMethod;
			}
			return method;
		}

		public bool IsPure()
		{
			if (!IsStatic())
				return false;
			for (FuVar? param = this.FirstParameter(); param != null; param = param!.NextVar()) {
				switch (param!.Type) {
				case FuNumericType:
				case FuEnum:
				case FuStringType:
					break;
				default:
					return false;
				}
			}
			return this.Body is FuReturn ret && ret.Value!.IsConst(true);
		}

		public override string GetHover()
		{
			StringWriter w = new StringWriter();
			if (this.CallType != FuCallType.Normal) {
				w.Write(CallTypeToString(this.CallType));
				w.Write(' ');
			}
			WriteTypeAndName(w);
			if (!IsStatic() && IsMutator())
				w.Write('!');
			w.Write('(');
			for (FuVar? param = FirstParameter(); param != null;) {
				param!.WriteTypeAndName(w);
				param = param!.NextVar();
				if (param == null)
					break;
				w.Write(", ");
			}
			w.Write(')');
			return w.ToString();
		}
	}

	class FuMethodGroup : FuMember
	{
		internal FuMethodGroup()
		{
		}

		internal readonly FuMethod?[] Methods = new FuMethod?[2];

		public override bool IsStatic()
		{
			throw new NotImplementedException();
		}

		public static FuMethodGroup New(FuMethod method0, FuMethod method1)
		{
			FuMethodGroup result = new FuMethodGroup { Visibility = method0.Visibility, Name = method0.Name };
			result.Methods[0] = method0;
			result.Methods[1] = method1;
			return result;
		}
	}

	public abstract class FuContainerType : FuType
	{

		internal bool IsPublic = false;

		internal int StartLine;

		internal int StartColumn;

		internal int EndLine;

		internal int EndColumn;

		public override bool IsConst(bool varIsConst) => true;
	}

	public class FuEnum : FuContainerType
	{

		internal bool HasExplicitValue = false;

		public FuSymbol GetFirstValue()
		{
			FuSymbol symbol = this.First!;
			while (!(symbol is FuConst))
				symbol = symbol.Next!;
			return symbol;
		}

		public void AcceptValues(FuVisitor visitor)
		{
			FuConst? previous = null;
			for (FuSymbol? symbol = this.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuConst konst) {
					visitor.VisitEnumValue(konst, previous);
					previous = konst;
				}
			}
		}

		public override string GetHover() => $"enum {this.Name}";
	}

	class FuEnumFlags : FuEnum
	{
	}

	public class FuClass : FuContainerType
	{

		internal FuCallType CallType;

		internal int TypeParameterCount = 0;

		internal bool HasSubclasses = false;

		internal readonly FuSymbolReference BaseClass = new FuSymbolReference();

		internal FuMethodBase? Constructor;

		internal readonly List<FuConst> ConstArrays = new List<FuConst>();

		internal readonly SortedSet<string> CppFriends = new SortedSet<string>();

		readonly List<FuNative> Natives = new List<FuNative>();

		public bool HasBaseClass() => this.BaseClass.Name.Length > 0;

		internal void SetBaseClass(FuClass baseClass)
		{
			this.Parent = baseClass;
			this.BaseClass.Name = baseClass.Name;
			this.BaseClass.Symbol = baseClass;
		}

		public bool AddsVirtualMethods()
		{
			for (FuSymbol? symbol = this.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMethod method && method.IsAbstractOrVirtual())
					return true;
			}
			return false;
		}

		public static FuClass New(FuCallType callType, FuId id, string name, int typeParameterCount = 0) => new FuClass { CallType = callType, Id = id, Name = name, TypeParameterCount = typeParameterCount };

		public void AddMethod(FuType type, FuId id, string name, bool isMutator, FuVar? param0 = null, FuVar? param1 = null, FuVar? param2 = null, FuVar? param3 = null)
		{
			Add(FuMethod.New(this, FuVisibility.Public, FuCallType.Normal, type, id, name, isMutator, param0, param1, param2, param3));
		}

		public void AddStaticMethod(FuType type, FuId id, string name, FuVar? param0 = null, FuVar? param1 = null, FuVar? param2 = null)
		{
			Add(FuMethod.New(this, FuVisibility.Public, FuCallType.Static, type, id, name, false, param0, param1, param2));
		}

		public void AddNative(FuNative nat)
		{
			AddToList(nat);
			this.Natives.Add(nat);
		}

		public bool IsSameOrBaseOf(FuClass derived)
		{
			while (derived != this) {
				if (derived.Parent is FuClass parent)
					derived = parent;
				else
					return false;
			}
			return true;
		}

		public FuClass? GetLowestCommonAncestor(FuClass other)
		{
			for (;;) {
				if (other.IsSameOrBaseOf(this))
					return other;
				if (other.Parent is FuClass parent)
					other = parent;
				else
					return null;
			}
		}

		public bool HasToString() => TryLookup("ToString", false) is FuMethod method && method.Id == FuId.ClassToString;

		public bool AddsToString() => this.Dict.ContainsKey("ToString") && this.Dict["ToString"] is FuMethod method && method.Id == FuId.ClassToString && method.CallType != FuCallType.Override && method.CallType != FuCallType.Sealed;

		public override string GetHover() => $"class {this.Name}";
	}

	public class FuClassType : FuType
	{

		internal FuClass Class = null!;

		internal FuType? TypeArg0;

		internal FuType? TypeArg1;

		public FuType GetElementType() => this.TypeArg0!;

		public FuType GetKeyType() => this.TypeArg0!;

		public FuType GetValueType() => this.TypeArg1!;

		public override bool IsArray() => this.Class.Id == FuId.ArrayPtrClass || this.Class.Id == FuId.ArrayStorageClass;

		public override FuType GetBaseType() => IsArray() ? GetElementType().GetBaseType() : this;

		internal bool EqualTypeArguments(FuClassType right)
		{
			switch (this.Class.TypeParameterCount) {
			case 0:
				return true;
			case 1:
				return this.TypeArg0!.EqualsType(right.TypeArg0!);
			case 2:
				return this.TypeArg0!.EqualsType(right.TypeArg0!) && this.TypeArg1!.EqualsType(right.TypeArg1!);
			default:
				throw new NotImplementedException();
			}
		}

		protected bool IsAssignableFromClass(FuClassType right) => this.Class.IsSameOrBaseOf(right.Class) && EqualTypeArguments(right);

		public override bool IsAssignableFrom(FuType right)
		{
			return (this.Nullable && right.Id == FuId.NullType) || (right is FuClassType rightClass && IsAssignableFromClass(rightClass));
		}

		protected bool EqualsTypeInternal(FuClassType that) => this.Nullable == that.Nullable && this.Class == that.Class && EqualTypeArguments(that);

		public override bool EqualsType(FuType right) => right is FuClassType that && !(right is FuReadWriteClassType) && EqualsTypeInternal(that);

		public override string GetArraySuffix() => IsArray() ? "[]" : "";

		public virtual string GetClassSuffix() => "";

		string GetNullableSuffix() => this.Nullable ? "?" : "";

		public override string ToString()
		{
			if (IsArray())
				return $"{GetElementType().GetBaseType()}{GetArraySuffix()}{GetNullableSuffix()}{GetElementType().GetArraySuffix()}";
			switch (this.Class.TypeParameterCount) {
			case 0:
				return $"{this.Class.Name}{GetClassSuffix()}{GetNullableSuffix()}";
			case 1:
				return $"{this.Class.Name}<{this.TypeArg0}>{GetClassSuffix()}{GetNullableSuffix()}";
			case 2:
				return $"{this.Class.Name}<{this.TypeArg0}, {this.TypeArg1}>{GetClassSuffix()}{GetNullableSuffix()}";
			default:
				throw new NotImplementedException();
			}
		}
	}

	public class FuReadWriteClassType : FuClassType
	{

		public override bool IsAssignableFrom(FuType right)
		{
			return (this.Nullable && right.Id == FuId.NullType) || (right is FuReadWriteClassType rightClass && IsAssignableFromClass(rightClass));
		}

		public override bool EqualsType(FuType right) => right is FuReadWriteClassType that && !(right is FuOwningType) && EqualsTypeInternal(that);

		public override string GetArraySuffix() => IsArray() ? "[]!" : "";

		public override string GetClassSuffix() => "!";
	}

	public abstract class FuOwningType : FuReadWriteClassType
	{
	}

	public class FuStorageType : FuOwningType
	{

		public override bool IsFinal() => this.Class.Id != FuId.MatchClass;

		public override bool IsAssignableFrom(FuType right) => right is FuStorageType rightClass && this.Class == rightClass.Class && EqualTypeArguments(rightClass);

		public override bool EqualsType(FuType right) => right is FuStorageType that && EqualsTypeInternal(that);

		public override string GetClassSuffix() => "()";
	}

	class FuDynamicPtrType : FuOwningType
	{

		internal bool Unique = false;

		public override bool IsAssignableFrom(FuType right)
		{
			return (this.Nullable && right.Id == FuId.NullType) || (right is FuDynamicPtrType rightClass && IsAssignableFromClass(rightClass));
		}

		public override bool EqualsType(FuType right) => right is FuDynamicPtrType that && EqualsTypeInternal(that);

		public override string GetArraySuffix() => IsArray() ? "[]#" : "";

		public override string GetClassSuffix() => "#";
	}

	public class FuArrayStorageType : FuStorageType
	{

		internal FuExpr LengthExpr = null!;

		internal int Length;

		internal bool PtrTaken = false;

		public override FuType GetBaseType() => GetElementType().GetBaseType();

		public override bool IsArray() => true;

		public override string GetArraySuffix() => $"[{this.Length}]";

		public override bool EqualsType(FuType right) => right is FuArrayStorageType that && GetElementType().EqualsType(that.GetElementType()) && this.Length == that.Length;

		public override FuType GetStorageType() => GetElementType().GetStorageType();
	}

	class FuStringType : FuClassType
	{

		public override bool EqualsType(FuType right) => this == right;
	}

	class FuStringStorageType : FuStringType
	{

		public override bool IsAssignableFrom(FuType right) => right is FuStringType;

		public override string GetClassSuffix() => "()";
	}

	class FuPrintableType : FuType
	{

		public override bool IsAssignableFrom(FuType right)
		{
			switch (right) {
			case FuNumericType:
			case FuStringType:
				return true;
			case FuClassType klass:
				return klass.Class.HasToString();
			default:
				return false;
			}
		}
	}

	public class FuSystem : FuScope
	{
		internal FuSystem()
		{
			this.Parent = null;
			FuSymbol basePtr = FuVar.New(null, "base");
			basePtr.Id = FuId.BasePtr;
			Add(basePtr);
			AddMinMaxValue(this.IntType, -2147483648, 2147483647);
			FuMethod intTryParseMethod = FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.IntTryParse, "TryParse", true, FuVar.New(this.StringPtrType, "value"), FuVar.New(this.IntType, "radix", NewLiteralLong(0)));
			this.IntType.Add(intTryParseMethod);
			Add(this.IntType);
			this.UIntType.Name = "uint";
			Add(this.UIntType);
			this.NIntType.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.NIntTryParse, "TryParse", true, FuVar.New(this.StringPtrType, "value"), FuVar.New(this.IntType, "radix", NewLiteralLong(0))));
			Add(this.NIntType);
			AddMinMaxValue(this.LongType, -9223372036854775808, 9223372036854775807);
			this.LongType.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.LongTryParse, "TryParse", true, FuVar.New(this.StringPtrType, "value"), FuVar.New(this.IntType, "radix", NewLiteralLong(0))));
			Add(this.LongType);
			this.ByteType.Name = "byte";
			Add(this.ByteType);
			FuRangeType sByteType = FuRangeType.New(-128, 0x7f);
			sByteType.Name = "sbyte";
			Add(sByteType);
			FuRangeType shortType = FuRangeType.New(-32768, 0x7fff);
			shortType.Name = "short";
			Add(shortType);
			FuRangeType ushortType = FuRangeType.New(0, 0xffff);
			ushortType.Name = "ushort";
			Add(ushortType);
			this.FloatType.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.FloatTryParse, "TryParse", true, FuVar.New(this.StringPtrType, "value")));
			Add(this.FloatType);
			FuMethod doubleTryParseMethod = FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.DoubleTryParse, "TryParse", true, FuVar.New(this.StringPtrType, "value"));
			this.DoubleType.Add(doubleTryParseMethod);
			Add(this.DoubleType);
			Add(this.BoolType);
			this.StringClass.AddMethod(this.BoolType, FuId.StringContains, "Contains", false, FuVar.New(this.StringPtrType, "value"));
			this.StringClass.AddMethod(this.BoolType, FuId.StringEndsWith, "EndsWith", false, FuVar.New(this.StringPtrType, "value"));
			this.StringClass.AddMethod(this.NIntType, FuId.StringIndexOf, "IndexOf", false, FuVar.New(this.StringPtrType, "value"), FuVar.New(this.NIntType, "startIndex", NewLiteralLong(0)));
			this.StringClass.AddMethod(this.NIntType, FuId.StringLastIndexOf, "LastIndexOf", false, FuVar.New(this.StringPtrType, "value"));
			FuProperty stringLengthProperty = FuProperty.New(this.NIntType, FuId.StringLength, "Length");
			this.StringClass.Add(stringLengthProperty);
			this.StringClass.AddMethod(this.StringStorageType, FuId.StringReplace, "Replace", false, FuVar.New(this.StringPtrType, "oldValue"), FuVar.New(this.StringPtrType, "newValue"));
			this.StringClass.AddMethod(this.BoolType, FuId.StringStartsWith, "StartsWith", false, FuVar.New(this.StringPtrType, "value"));
			FuMethod stringSubstringMethod = FuMethod.New(this.StringClass, FuVisibility.Public, FuCallType.Normal, this.StringStorageType, FuId.StringSubstring, "Substring", false, FuVar.New(this.NIntType, "offset"), FuVar.New(this.NIntType, "length", NewLiteralLong(-1)));
			this.StringClass.Add(stringSubstringMethod);
			this.StringClass.AddMethod(this.StringStorageType, FuId.StringToLower, "ToLower", false);
			this.StringClass.AddMethod(this.StringStorageType, FuId.StringToUpper, "ToUpper", false);
			this.StringPtrType.Class = this.StringClass;
			Add(this.StringPtrType);
			this.StringNullablePtrType.Class = this.StringClass;
			this.StringStorageType.Class = this.StringClass;
			FuMethod arrayBinarySearchPart = FuMethod.New(null, FuVisibility.NumericElementType, FuCallType.Normal, this.NIntType, FuId.ArrayBinarySearchPart, "BinarySearch", false, FuVar.New(this.TypeParam0, "value"), FuVar.New(this.NIntType, "startIndex"), FuVar.New(this.NIntType, "count"));
			this.ArrayPtrClass.Add(arrayBinarySearchPart);
			this.ArrayPtrClass.AddMethod(this.VoidType, FuId.ArrayCopyTo, "CopyTo", false, FuVar.New(this.NIntType, "sourceIndex"), FuVar.New(new FuReadWriteClassType { Class = this.ArrayPtrClass, TypeArg0 = this.TypeParam0 }, "destinationArray"), FuVar.New(this.NIntType, "destinationIndex"), FuVar.New(this.NIntType, "count"));
			FuMethod arrayFillPart = FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.ArrayFillPart, "Fill", true, FuVar.New(this.TypeParam0, "value"), FuVar.New(this.NIntType, "startIndex"), FuVar.New(this.NIntType, "count"));
			this.ArrayPtrClass.Add(arrayFillPart);
			FuMethod arraySortPart = FuMethod.New(null, FuVisibility.NumericElementType, FuCallType.Normal, this.VoidType, FuId.ArraySortPart, "Sort", true, FuVar.New(this.NIntType, "startIndex"), FuVar.New(this.NIntType, "count"));
			this.ArrayPtrClass.Add(arraySortPart);
			this.ArrayStorageClass.Parent = this.ArrayPtrClass;
			this.ArrayStorageClass.Add(FuMethodGroup.New(FuMethod.New(this.ArrayStorageClass, FuVisibility.NumericElementType, FuCallType.Normal, this.NIntType, FuId.ArrayBinarySearchAll, "BinarySearch", false, FuVar.New(this.TypeParam0, "value")), arrayBinarySearchPart));
			this.ArrayStorageClass.AddMethod(this.BoolType, FuId.ArrayContains, "Contains", false, FuVar.New(this.TypeParam0, "value"));
			this.ArrayStorageClass.Add(FuMethodGroup.New(FuMethod.New(this.ArrayStorageClass, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.ArrayFillAll, "Fill", true, FuVar.New(this.TypeParam0, "value")), arrayFillPart));
			this.ArrayStorageClass.Add(FuProperty.New(this.NIntType, FuId.ArrayLength, "Length"));
			this.ArrayStorageClass.Add(FuMethodGroup.New(FuMethod.New(this.ArrayStorageClass, FuVisibility.NumericElementType, FuCallType.Normal, this.VoidType, FuId.ArraySortAll, "Sort", true), arraySortPart));
			this.ExceptionClass.IsPublic = true;
			Add(this.ExceptionClass);
			FuType typeParam0NotFinal = new FuType { Id = FuId.TypeParam0NotFinal, Name = "T" };
			FuType typeParam0Predicate = new FuType { Id = FuId.TypeParam0Predicate, Name = "Predicate<T>" };
			FuClass listClass = AddCollection(FuId.ListClass, "List", 1, FuId.ListClear, FuId.ListCount);
			FuMethod listAddMethod = FuMethod.New(listClass, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.ListAdd, "Add", true, FuVar.New(typeParam0NotFinal, "value"));
			listClass.Add(listAddMethod);
			listClass.AddMethod(this.VoidType, FuId.ListAddRange, "AddRange", true, FuVar.New(new FuClassType { Class = listClass, TypeArg0 = this.TypeParam0 }, "source"));
			listClass.AddMethod(this.BoolType, FuId.ListAll, "All", false, FuVar.New(typeParam0Predicate, "predicate"));
			listClass.AddMethod(this.BoolType, FuId.ListAny, "Any", false, FuVar.New(typeParam0Predicate, "predicate"));
			listClass.AddMethod(this.BoolType, FuId.ListContains, "Contains", false, FuVar.New(this.TypeParam0, "value"));
			listClass.AddMethod(this.VoidType, FuId.ListCopyTo, "CopyTo", false, FuVar.New(this.NIntType, "sourceIndex"), FuVar.New(new FuReadWriteClassType { Class = this.ArrayPtrClass, TypeArg0 = this.TypeParam0 }, "destinationArray"), FuVar.New(this.NIntType, "destinationIndex"), FuVar.New(this.NIntType, "count"));
			listClass.AddMethod(this.NIntType, FuId.ListIndexOf, "IndexOf", false, FuVar.New(this.TypeParam0, "value"));
			listClass.AddMethod(this.VoidType, FuId.ListInsert, "Insert", true, FuVar.New(this.NIntType, "index"), FuVar.New(typeParam0NotFinal, "value"));
			listClass.AddMethod(this.TypeParam0, FuId.ListLast, "Last", false);
			listClass.AddMethod(this.VoidType, FuId.ListRemoveAt, "RemoveAt", true, FuVar.New(this.NIntType, "index"));
			listClass.AddMethod(this.VoidType, FuId.ListRemoveRange, "RemoveRange", true, FuVar.New(this.NIntType, "index"), FuVar.New(this.NIntType, "count"));
			listClass.Add(FuMethodGroup.New(FuMethod.New(listClass, FuVisibility.NumericElementType, FuCallType.Normal, this.VoidType, FuId.ListSortAll, "Sort", true), FuMethod.New(listClass, FuVisibility.NumericElementType, FuCallType.Normal, this.VoidType, FuId.ListSortPart, "Sort", true, FuVar.New(this.NIntType, "startIndex"), FuVar.New(this.NIntType, "count"))));
			FuClass queueClass = AddCollection(FuId.QueueClass, "Queue", 1, FuId.QueueClear, FuId.QueueCount);
			queueClass.AddMethod(this.TypeParam0, FuId.QueueDequeue, "Dequeue", true);
			queueClass.AddMethod(this.VoidType, FuId.QueueEnqueue, "Enqueue", true, FuVar.New(this.TypeParam0, "value"));
			queueClass.AddMethod(this.TypeParam0, FuId.QueuePeek, "Peek", false);
			FuClass stackClass = AddCollection(FuId.StackClass, "Stack", 1, FuId.StackClear, FuId.StackCount);
			stackClass.AddMethod(this.TypeParam0, FuId.StackPeek, "Peek", false);
			stackClass.AddMethod(this.VoidType, FuId.StackPush, "Push", true, FuVar.New(this.TypeParam0, "value"));
			stackClass.AddMethod(this.TypeParam0, FuId.StackPop, "Pop", true);
			FuClass priorityQueueClass = AddCollection(FuId.PriorityQueueClass, "PriorityQueue", 2, FuId.PriorityQueueClear, FuId.PriorityQueueCount);
			priorityQueueClass.AddMethod(this.TypeParam0, FuId.PriorityQueueDequeue, "Dequeue", true);
			priorityQueueClass.AddMethod(this.VoidType, FuId.PriorityQueueEnqueue, "Enqueue", true, FuVar.New(this.TypeParam0, "element"), FuVar.New(this.TypeParam1, "priority"));
			priorityQueueClass.AddMethod(this.TypeParam0, FuId.PriorityQueuePeek, "Peek", false);
			AddSet(FuId.HashSetClass, "HashSet", FuId.HashSetAdd, FuId.HashSetClear, FuId.HashSetContains, FuId.HashSetCount, FuId.HashSetRemove);
			AddSet(FuId.SortedSetClass, "SortedSet", FuId.SortedSetAdd, FuId.SortedSetClear, FuId.SortedSetContains, FuId.SortedSetCount, FuId.SortedSetRemove);
			FuClass dictionaryClass = AddDictionary(FuId.DictionaryClass, "Dictionary", FuId.DictionaryClear, FuId.DictionaryContainsKey, FuId.DictionaryCount, FuId.DictionaryRemove);
			AddDictionary(FuId.SortedDictionaryClass, "SortedDictionary", FuId.SortedDictionaryClear, FuId.SortedDictionaryContainsKey, FuId.SortedDictionaryCount, FuId.SortedDictionaryRemove);
			AddDictionary(FuId.OrderedDictionaryClass, "OrderedDictionary", FuId.OrderedDictionaryClear, FuId.OrderedDictionaryContainsKey, FuId.OrderedDictionaryCount, FuId.OrderedDictionaryRemove);
			FuClass textWriterClass = FuClass.New(FuCallType.Normal, FuId.TextWriterClass, "TextWriter");
			textWriterClass.AddMethod(this.VoidType, FuId.TextWriterFlush, "Flush", true);
			FuMethod textWriterWriteMethod = FuMethod.New(textWriterClass, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.TextWriterWrite, "Write", true, FuVar.New(this.PrintableType, "value"));
			textWriterClass.Add(textWriterWriteMethod);
			FuMethod textWriterWriteCharMethod = FuMethod.New(textWriterClass, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.TextWriterWriteChar, "WriteChar", true, FuVar.New(this.IntType, "c"));
			textWriterClass.Add(textWriterWriteCharMethod);
			FuMethod textWriterWriteCodePointMethod = FuMethod.New(textWriterClass, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.TextWriterWriteCodePoint, "WriteCodePoint", true, FuVar.New(this.IntType, "c"));
			textWriterClass.Add(textWriterWriteCodePointMethod);
			textWriterClass.AddMethod(this.VoidType, FuId.TextWriterWriteLine, "WriteLine", true, FuVar.New(this.PrintableType, "value", NewLiteralString("")));
			Add(textWriterClass);
			FuClass consoleClass = FuClass.New(FuCallType.Static, FuId.None, "Console");
			consoleClass.AddStaticMethod(this.StringStorageType, FuId.ConsoleReadLine, "ReadLine");
			consoleClass.AddStaticMethod(this.VoidType, FuId.ConsoleWrite, "Write", FuVar.New(this.PrintableType, "value"));
			consoleClass.AddStaticMethod(this.VoidType, FuId.ConsoleWriteLine, "WriteLine", FuVar.New(this.PrintableType, "value", NewLiteralString("")));
			FuStorageType textWriterStorage = new FuStorageType { Class = textWriterClass };
			consoleClass.Add(FuStaticProperty.New(textWriterStorage, FuId.ConsoleError, "Error"));
			consoleClass.Add(FuStaticProperty.New(textWriterStorage, FuId.ConsoleOut, "Out"));
			Add(consoleClass);
			FuClass stringWriterClass = FuClass.New(FuCallType.Sealed, FuId.StringWriterClass, "StringWriter");
			stringWriterClass.AddMethod(this.VoidType, FuId.StringWriterClear, "Clear", true);
			FuMethod stringWriterToStringMethod = FuMethod.New(stringWriterClass, FuVisibility.Public, FuCallType.Normal, this.StringPtrType, FuId.StringWriterToString, "ToString", false);
			stringWriterClass.Add(stringWriterToStringMethod);
			Add(stringWriterClass);
			stringWriterClass.Parent = textWriterClass;
			FuClass bitConverterClass = FuClass.New(FuCallType.Static, FuId.None, "BitConverter");
			bitConverterClass.AddStaticMethod(this.FloatType, FuId.BitConverterInt32BitsToSingle, "Int32BitsToSingle", FuVar.New(this.IntType, "value"));
			bitConverterClass.AddStaticMethod(this.DoubleType, FuId.BitConverterInt64BitsToDouble, "Int64BitsToDouble", FuVar.New(this.LongType, "value"));
			bitConverterClass.AddStaticMethod(this.IntType, FuId.BitConverterSingleToInt32Bits, "SingleToInt32Bits", FuVar.New(this.FloatType, "value"));
			bitConverterClass.AddStaticMethod(this.LongType, FuId.BitConverterDoubleToInt64Bits, "DoubleToInt64Bits", FuVar.New(this.DoubleType, "value"));
			Add(bitConverterClass);
			FuClass convertClass = FuClass.New(FuCallType.Static, FuId.None, "Convert");
			convertClass.AddStaticMethod(this.StringStorageType, FuId.ConvertToBase64String, "ToBase64String", FuVar.New(new FuClassType { Class = this.ArrayPtrClass, TypeArg0 = this.ByteType }, "bytes"), FuVar.New(this.NIntType, "offset"), FuVar.New(this.NIntType, "length"));
			Add(convertClass);
			FuClass utf8EncodingClass = FuClass.New(FuCallType.Sealed, FuId.None, "UTF8Encoding");
			utf8EncodingClass.AddMethod(this.NIntType, FuId.UTF8GetByteCount, "GetByteCount", false, FuVar.New(this.StringPtrType, "str"));
			utf8EncodingClass.Add(FuMethodGroup.New(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, new FuClassType { Class = this.ArrayPtrClass, TypeArg0 = this.ByteType }, FuId.UTF8GetBytesAlloc, "GetBytes", false, FuVar.New(this.StringPtrType, "str")), FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.VoidType, FuId.UTF8GetBytesCopy, "GetBytes", false, FuVar.New(this.StringPtrType, "str"), FuVar.New(new FuReadWriteClassType { Class = this.ArrayPtrClass, TypeArg0 = this.ByteType }, "bytes"), FuVar.New(this.NIntType, "byteIndex"))));
			utf8EncodingClass.AddMethod(this.StringStorageType, FuId.UTF8GetString, "GetString", false, FuVar.New(new FuClassType { Class = this.ArrayPtrClass, TypeArg0 = this.ByteType }, "bytes"), FuVar.New(this.NIntType, "offset"), FuVar.New(this.NIntType, "length"));
			FuClass encodingClass = FuClass.New(FuCallType.Static, FuId.None, "Encoding");
			encodingClass.Add(FuStaticProperty.New(utf8EncodingClass, FuId.None, "UTF8"));
			Add(encodingClass);
			FuClass environmentClass = FuClass.New(FuCallType.Static, FuId.None, "Environment");
			environmentClass.AddStaticMethod(this.StringNullablePtrType, FuId.EnvironmentGetEnvironmentVariable, "GetEnvironmentVariable", FuVar.New(this.StringPtrType, "name"));
			Add(environmentClass);
			FuClass dateTimeOffsetClass = FuClass.New(FuCallType.Abstract, FuId.None, "DateTimeOffset");
			dateTimeOffsetClass.Add(FuStaticProperty.New(new FuClassType { Class = dateTimeOffsetClass }, FuId.None, "UtcNow"));
			dateTimeOffsetClass.AddMethod(this.LongType, FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds, "ToUnixTimeMilliseconds", false);
			Add(dateTimeOffsetClass);
			this.RegexOptionsEnum = NewEnum(true);
			this.RegexOptionsEnum.IsPublic = true;
			this.RegexOptionsEnum.Id = FuId.RegexOptionsEnum;
			this.RegexOptionsEnum.Name = "RegexOptions";
			FuConst regexOptionsNone = NewConstLong("None", 0);
			AddEnumValue(this.RegexOptionsEnum, regexOptionsNone);
			AddEnumValue(this.RegexOptionsEnum, NewConstLong("IgnoreCase", 1));
			AddEnumValue(this.RegexOptionsEnum, NewConstLong("Multiline", 2));
			AddEnumValue(this.RegexOptionsEnum, NewConstLong("Singleline", 16));
			Add(this.RegexOptionsEnum);
			FuClass regexClass = FuClass.New(FuCallType.Sealed, FuId.RegexClass, "Regex");
			regexClass.AddStaticMethod(this.StringStorageType, FuId.RegexEscape, "Escape", FuVar.New(this.StringPtrType, "str"));
			regexClass.Add(FuMethodGroup.New(FuMethod.New(null, FuVisibility.Public, FuCallType.Static, this.BoolType, FuId.RegexIsMatchStr, "IsMatch", false, FuVar.New(this.StringPtrType, "input"), FuVar.New(this.StringPtrType, "pattern"), FuVar.New(this.RegexOptionsEnum, "options", regexOptionsNone)), FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.RegexIsMatchRegex, "IsMatch", false, FuVar.New(this.StringPtrType, "input"))));
			regexClass.AddStaticMethod(new FuDynamicPtrType { Class = regexClass }, FuId.RegexCompile, "Compile", FuVar.New(this.StringPtrType, "pattern"), FuVar.New(this.RegexOptionsEnum, "options", regexOptionsNone));
			Add(regexClass);
			FuClass matchClass = FuClass.New(FuCallType.Sealed, FuId.MatchClass, "Match");
			matchClass.Add(FuMethodGroup.New(FuMethod.New(matchClass, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.MatchFindStr, "Find", true, FuVar.New(this.StringPtrType, "input"), FuVar.New(this.StringPtrType, "pattern"), FuVar.New(this.RegexOptionsEnum, "options", regexOptionsNone)), FuMethod.New(matchClass, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.MatchFindRegex, "Find", true, FuVar.New(this.StringPtrType, "input"), FuVar.New(new FuClassType { Class = regexClass }, "pattern"))));
			matchClass.Add(FuProperty.New(this.NIntType, FuId.MatchStart, "Start"));
			matchClass.Add(FuProperty.New(this.NIntType, FuId.MatchEnd, "End"));
			matchClass.AddMethod(this.StringStorageType, FuId.MatchGetCapture, "GetCapture", false, FuVar.New(this.UIntType, "group"));
			matchClass.Add(FuProperty.New(this.NIntType, FuId.MatchLength, "Length"));
			matchClass.Add(FuProperty.New(this.StringStorageType, FuId.MatchValue, "Value"));
			Add(matchClass);
			FuClass jsonElementClass = FuClass.New(FuCallType.Abstract, FuId.JsonElementClass, "JsonElement");
			FuDynamicPtrType jsonElementPtr = new FuDynamicPtrType { Class = jsonElementClass };
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsObject, "IsObject");
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsArray, "IsArray");
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsString, "IsString");
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsNumber, "IsNumber");
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsBoolean, "IsBoolean");
			AddFalseMethod(jsonElementClass, FuCallType.Virtual, FuId.JsonElementIsNull, "IsNull");
			AddVirtualAssertFalseMethod(jsonElementClass, new FuClassType { Class = dictionaryClass, TypeArg0 = this.StringStorageType, TypeArg1 = jsonElementPtr }, FuId.JsonElementGetObject, "GetObject");
			AddVirtualAssertFalseMethod(jsonElementClass, new FuClassType { Class = listClass, TypeArg0 = jsonElementPtr }, FuId.JsonElementGetArray, "GetArray");
			AddVirtualAssertFalseMethod(jsonElementClass, this.StringPtrType, FuId.JsonElementGetString, "GetString");
			AddVirtualAssertFalseMethod(jsonElementClass, this.DoubleType, FuId.JsonElementGetDouble, "GetDouble");
			AddVirtualAssertFalseMethod(jsonElementClass, this.BoolType, FuId.JsonElementGetBoolean, "GetBoolean");
			FuMethod jsonElementParseMethod = FuMethod.New(null, FuVisibility.Public, FuCallType.Static, jsonElementPtr, FuId.JsonElementParse, "Parse", false);
			FuClass jsonParserClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonParser");
			FuMethod jsonParserTryParseMethod = FuMethod.New(null, FuVisibility.Internal, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, FuId.None, "TryParse", true);
			{
				FuVar sParam = FuVar.New(this.StringPtrType, "s");
				jsonElementParseMethod.Parameters.Add(sParam);
				FuBlock methodBlock = new FuBlock();
				FuVar parserVar = FuVar.New(new FuStorageType { Class = jsonParserClass }, "parser");
				methodBlock.Statements.Add(parserVar);
				methodBlock.Add(parserVar);
				FuCallExpr call = NewMethodCall(parserVar, jsonParserTryParseMethod);
				call.Arguments.Add(NewSymbolReference(sParam));
				methodBlock.Statements.Add(new FuReturn { Value = call });
				jsonElementParseMethod.Body = methodBlock;
			}
			jsonElementClass.Add(jsonElementParseMethod);
			Add(jsonElementClass);
			this.JsonClasses[0] = jsonElementClass;
			FuClass jsonObjectClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonObject");
			FuField jsonObjectValueField = new FuField { Visibility = FuVisibility.Internal, Type = new FuStorageType { Class = dictionaryClass, TypeArg0 = this.StringStorageType, TypeArg1 = jsonElementPtr }, Name = "Value" };
			jsonObjectClass.Add(jsonObjectValueField);
			AddOverrideTrueMethod(jsonObjectClass, "IsObject");
			AddJsonGetMethod(jsonObjectClass, new FuClassType { Class = dictionaryClass, TypeArg0 = this.StringStorageType, TypeArg1 = jsonElementPtr }, "GetObject", jsonObjectValueField);
			jsonObjectClass.CppFriends.Add("JsonParser");
			Add(jsonObjectClass);
			jsonObjectClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[1] = jsonObjectClass;
			FuClass jsonArrayClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonArray");
			FuField jsonArrayValueField = new FuField { Visibility = FuVisibility.Internal, Type = new FuStorageType { Class = listClass, TypeArg0 = jsonElementPtr }, Name = "Value" };
			jsonArrayClass.Add(jsonArrayValueField);
			AddOverrideTrueMethod(jsonArrayClass, "IsArray");
			AddJsonGetMethod(jsonArrayClass, new FuClassType { Class = listClass, TypeArg0 = jsonElementPtr }, "GetArray", jsonArrayValueField);
			jsonArrayClass.CppFriends.Add("JsonParser");
			Add(jsonArrayClass);
			jsonArrayClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[2] = jsonArrayClass;
			FuClass jsonStringClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonString");
			FuField jsonStringValueField = new FuField { Visibility = FuVisibility.Internal, Type = this.StringStorageType, Name = "Value" };
			jsonStringClass.Add(jsonStringValueField);
			AddOverrideTrueMethod(jsonStringClass, "IsString");
			AddJsonGetMethod(jsonStringClass, this.StringPtrType, "GetString", jsonStringValueField);
			jsonStringClass.CppFriends.Add("JsonParser");
			Add(jsonStringClass);
			jsonStringClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[3] = jsonStringClass;
			FuClass jsonNumberClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonNumber");
			FuField jsonNumberValueField = new FuField { Visibility = FuVisibility.Internal, Type = this.DoubleType, Name = "Value" };
			jsonNumberClass.Add(jsonNumberValueField);
			AddOverrideTrueMethod(jsonNumberClass, "IsNumber");
			AddJsonGetMethod(jsonNumberClass, this.DoubleType, "GetDouble", jsonNumberValueField);
			jsonNumberClass.CppFriends.Add("JsonParser");
			Add(jsonNumberClass);
			jsonNumberClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[4] = jsonNumberClass;
			FuClass jsonBooleanClass = FuClass.New(FuCallType.Normal, FuId.None, "JsonBoolean");
			AddOverrideTrueMethod(jsonBooleanClass, "IsBoolean");
			AddFalseMethod(jsonBooleanClass, FuCallType.Override, FuId.None, "GetBoolean");
			Add(jsonBooleanClass);
			jsonBooleanClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[5] = jsonBooleanClass;
			FuClass jsonTrueClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonTrue");
			AddOverrideTrueMethod(jsonTrueClass, "GetBoolean");
			Add(jsonTrueClass);
			jsonTrueClass.SetBaseClass(jsonBooleanClass);
			this.JsonClasses[6] = jsonTrueClass;
			FuClass jsonNullClass = FuClass.New(FuCallType.Sealed, FuId.None, "JsonNull");
			AddOverrideTrueMethod(jsonNullClass, "IsNull");
			Add(jsonNullClass);
			jsonNullClass.SetBaseClass(jsonElementClass);
			this.JsonClasses[7] = jsonNullClass;
			FuField inputField = new FuField { Visibility = FuVisibility.Private, Type = this.StringPtrType, Name = "Input" };
			jsonParserClass.Add(inputField);
			FuField offsetField = new FuField { Visibility = FuVisibility.Private, Type = this.NIntType, Name = "Offset" };
			jsonParserClass.Add(offsetField);
			FuField inputLengthField = new FuField { Visibility = FuVisibility.Private, Type = this.NIntType, Name = "InputLength" };
			jsonParserClass.Add(inputLengthField);
			FuMethod jsonParserSkipWhitespaceMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, this.BoolType, FuId.None, "SkipWhitespace", true);
			{
				FuBlock methodBlock = new FuBlock();
				FuBlock whileBlock = new FuBlock();
				methodBlock.Statements.Add(new FuWhile { Cond = NewOffsetLessInputLength(offsetField, inputLengthField), Body = whileBlock });
				FuSwitch switch_ = new FuSwitch { Value = NewInputAtOffset(inputField, offsetField) };
				switch_.Cases.Add(new FuCase());
				FuCase kase = switch_.Cases[0];
				AddCaseCharValue(kase, '\t');
				AddCaseCharValue(kase, '\n');
				AddCaseCharValue(kase, '\r');
				AddCaseCharValue(kase, ' ');
				kase.Body.Add(new FuBreak { LoopOrSwitch = switch_ });
				switch_.DefaultBody.Add(NewReturnTrue());
				whileBlock.Statements.Add(switch_);
				whileBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				methodBlock.Statements.Add(new FuReturn { Value = new FuLiteralFalse { Type = this.BoolType } });
				jsonParserSkipWhitespaceMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserSkipWhitespaceMethod);
			FuMethod jsonParserParseObjectMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonObjectClass }, FuId.None, "ParseObject", true);
			FuMethod jsonParserParseStringMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonStringClass }, FuId.None, "ParseString", true);
			FuMethod jsonParserParseWhitespaceAndElementMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, FuId.None, "ParseWhitespaceAndElement", true);
			{
				FuBlock methodBlock = new FuBlock();
				methodBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				methodBlock.Statements.Add(new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) }, OnTrue = NewReturnNull(), OnFalse = null });
				FuVar resultVar = NewDynamicResult(jsonObjectClass);
				methodBlock.Statements.Add(resultVar);
				methodBlock.Add(resultVar);
				FuBlock ifBlock = new FuBlock();
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '}' } }, OnTrue = ifBlock, OnFalse = null });
				ifBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				ifBlock.Statements.Add(new FuReturn { Value = NewSymbolReference(resultVar) });
				FuBlock whileBlock = new FuBlock();
				whileBlock.SetCompletesNormally(true);
				methodBlock.Statements.Add(new FuWhile { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '"' } }, Body = whileBlock });
				FuVar keyVar = FuVar.New(new FuDynamicPtrType { Nullable = true, Class = jsonStringClass }, "key", NewCall(jsonParserParseStringMethod));
				whileBlock.Statements.Add(keyVar);
				whileBlock.Add(keyVar);
				whileBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = NewSymbolReference(keyVar), Op = FuToken.Equal, Right = new FuLiteralNull { Type = this.NullType } }, Op = FuToken.CondOr, Right = new FuBinaryExpr { Type = this.BoolType, Left = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) }, Op = FuToken.CondOr, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.NotEqual, Right = new FuLiteralChar { Type = this.IntType, Value = ':' } } } }, OnTrue = NewReturnNull(), OnFalse = null });
				whileBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				FuVar valueVar = FuVar.New(new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, "value", NewCall(jsonParserParseWhitespaceAndElementMethod));
				whileBlock.Statements.Add(valueVar);
				whileBlock.Add(valueVar);
				whileBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = NewSymbolReference(valueVar), Op = FuToken.Equal, Right = new FuLiteralNull { Type = this.NullType } }, Op = FuToken.CondOr, Right = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) } }, OnTrue = NewReturnNull(), OnFalse = null });
				whileBlock.Statements.Add(new FuBinaryExpr { Type = jsonElementPtr, Left = new FuBinaryExpr { Type = jsonElementPtr, Left = NewMemberReference(NewSymbolReference(resultVar), jsonObjectValueField), Op = FuToken.LeftBracket, Right = NewMemberReference(NewSymbolReference(keyVar), jsonStringValueField) }, Op = FuToken.Assign, Right = NewSymbolReference(valueVar) });
				FuSwitch switch_ = new FuSwitch { Value = new FuBinaryExpr { Type = this.IntType, Left = NewSymbolReference(inputField), Op = FuToken.LeftBracket, Right = new FuPostfixExpr { Type = this.NIntType, Inner = NewSymbolReference(offsetField), Op = FuToken.Increment } } };
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[0], ',');
				switch_.Cases[0].Body.Add(new FuBreak { LoopOrSwitch = switch_ });
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[1], '}');
				switch_.Cases[1].Body.Add(new FuReturn { Value = NewSymbolReference(resultVar) });
				switch_.DefaultBody.Add(NewReturnNull());
				whileBlock.Statements.Add(switch_);
				whileBlock.Statements.Add(new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) }, OnTrue = NewReturnNull(), OnFalse = null });
				methodBlock.Statements.Add(NewReturnNull());
				jsonParserParseObjectMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseObjectMethod);
			FuMethod jsonParserParseArrayMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonArrayClass }, FuId.None, "ParseArray", true);
			FuMethod jsonParserParseElementMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, FuId.None, "ParseElement", true);
			{
				FuBlock methodBlock = new FuBlock();
				methodBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				methodBlock.Statements.Add(new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) }, OnTrue = NewReturnNull(), OnFalse = null });
				FuVar resultVar = NewDynamicResult(jsonArrayClass);
				methodBlock.Statements.Add(resultVar);
				methodBlock.Add(resultVar);
				FuBlock ifBlock = new FuBlock();
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = ']' } }, OnTrue = ifBlock, OnFalse = null });
				ifBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				ifBlock.Statements.Add(new FuReturn { Value = NewSymbolReference(resultVar) });
				FuBlock doWhileBlock = new FuBlock();
				doWhileBlock.SetCompletesNormally(true);
				methodBlock.Statements.Add(new FuDoWhile { Body = doWhileBlock, Cond = NewCall(jsonParserSkipWhitespaceMethod) });
				FuVar elementVar = FuVar.New(new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, "element", NewCall(jsonParserParseElementMethod));
				doWhileBlock.Statements.Add(elementVar);
				doWhileBlock.Add(elementVar);
				doWhileBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = NewSymbolReference(elementVar), Op = FuToken.Equal, Right = new FuLiteralNull { Type = this.NullType } }, Op = FuToken.CondOr, Right = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(jsonParserSkipWhitespaceMethod) } }, OnTrue = NewReturnNull(), OnFalse = null });
				FuCallExpr addCall = new FuCallExpr { Type = this.VoidType, Method = NewMemberReference(NewMemberReference(NewSymbolReference(resultVar), jsonArrayValueField), listAddMethod) };
				addCall.Arguments.Add(NewSymbolReference(elementVar));
				doWhileBlock.Statements.Add(addCall);
				FuSwitch switch_ = new FuSwitch { Value = new FuBinaryExpr { Type = this.IntType, Left = NewSymbolReference(inputField), Op = FuToken.LeftBracket, Right = new FuPostfixExpr { Type = this.NIntType, Inner = NewSymbolReference(offsetField), Op = FuToken.Increment } } };
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[0], ',');
				switch_.Cases[0].Body.Add(new FuBreak { LoopOrSwitch = switch_ });
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[1], ']');
				switch_.Cases[1].Body.Add(new FuReturn { Value = NewSymbolReference(resultVar) });
				switch_.DefaultBody.Add(NewReturnNull());
				doWhileBlock.Statements.Add(switch_);
				methodBlock.Statements.Add(NewReturnNull());
				jsonParserParseArrayMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseArrayMethod);
			{
				FuBlock methodBlock = new FuBlock();
				methodBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				FuVar resultVar = FuVar.New(new FuStorageType { Class = stringWriterClass }, "result");
				methodBlock.Statements.Add(resultVar);
				methodBlock.Add(resultVar);
				FuVar startOffsetVar = FuVar.New(this.NIntType, "startOffset", NewSymbolReference(offsetField));
				methodBlock.Statements.Add(startOffsetVar);
				methodBlock.Add(startOffsetVar);
				FuBlock whileBlock = new FuBlock();
				FuWhile while_ = new FuWhile { Cond = NewOffsetLessInputLength(offsetField, inputLengthField), Body = whileBlock };
				FuSwitch switch_ = new FuSwitch { Value = NewInputAtOffset(inputField, offsetField) };
				switch_.Cases.Add(new FuCase());
				for (int i = 0; i < 32; i++)
					switch_.Cases[0].Values.Add(NewLiteralLong(i));
				switch_.Cases[0].Body.Add(NewReturnNull());
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[1], '"');
				switch_.Cases[1].Body.Add(NewWriteJsonStringPart(inputField, stringSubstringMethod, startOffsetVar, offsetField, resultVar, textWriterWriteMethod));
				FuAggregateInitializer init = new FuAggregateInitializer();
				init.Items.Add(new FuBinaryExpr { Left = NewSymbolReference(jsonStringValueField), Op = FuToken.Assign, Right = NewMethodCall(resultVar, stringWriterToStringMethod) });
				switch_.Cases[1].Body.Add(new FuReturn { Value = new FuPrefixExpr { Type = new FuDynamicPtrType { Class = jsonStringClass }, Op = FuToken.New, Inner = init } });
				switch_.Cases.Add(new FuCase());
				AddCaseCharValue(switch_.Cases[2], '\\');
				switch_.Cases[2].Body.Add(NewWriteJsonStringPart(inputField, stringSubstringMethod, startOffsetVar, offsetField, resultVar, textWriterWriteMethod));
				switch_.Cases[2].Body.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewSymbolReference(offsetField), Op = FuToken.GreaterOrEqual, Right = NewSymbolReference(inputLengthField) }, OnTrue = NewReturnNull(), OnFalse = null });
				FuSwitch switch2 = new FuSwitch { Value = NewInputAtOffset(inputField, offsetField) };
				switch2.Cases.Add(new FuCase());
				AddCaseCharValue(switch2.Cases[0], '"');
				AddCaseCharValue(switch2.Cases[0], '\\');
				AddCaseCharValue(switch2.Cases[0], '/');
				switch2.Cases[0].Body.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(startOffsetVar), Op = FuToken.Assign, Right = new FuPostfixExpr { Type = this.NIntType, Inner = NewSymbolReference(offsetField), Op = FuToken.Increment } });
				switch2.Cases[0].Body.Add(new FuContinue { Loop = while_ });
				AddJsonEscape(switch2, 'b', resultVar, textWriterWriteCharMethod, NewLiteralLong(8));
				AddJsonEscape(switch2, 'f', resultVar, textWriterWriteCharMethod, NewLiteralLong(12));
				AddJsonEscape(switch2, 'n', resultVar, textWriterWriteCharMethod, new FuLiteralChar { Type = this.IntType, Value = '\n' });
				AddJsonEscape(switch2, 'r', resultVar, textWriterWriteCharMethod, new FuLiteralChar { Type = this.IntType, Value = '\r' });
				AddJsonEscape(switch2, 't', resultVar, textWriterWriteCharMethod, new FuLiteralChar { Type = this.IntType, Value = '\t' });
				switch2.Cases.Add(new FuCase());
				AddCaseCharValue(switch2.Cases[6], 'u');
				switch2.Cases[6].Body.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(offsetField), Op = FuToken.Plus, Right = NewLiteralLong(5) }, Op = FuToken.GreaterOrEqual, Right = NewSymbolReference(inputLengthField) }, OnTrue = NewReturnNull(), OnFalse = null });
				FuVar cVar = FuVar.New(this.IntType, "c");
				switch2.Cases[6].Body.Add(cVar);
				FuCallExpr substringCall = NewMethodCall(inputField, stringSubstringMethod);
				substringCall.Arguments.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(offsetField), Op = FuToken.Plus, Right = NewLiteralLong(1) });
				substringCall.Arguments.Add(NewLiteralLong(4));
				FuCallExpr tryParseCall = NewMethodCall(cVar, intTryParseMethod);
				tryParseCall.Arguments.Add(substringCall);
				tryParseCall.Arguments.Add(NewLiteralLong(16));
				switch2.Cases[6].Body.Add(new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = tryParseCall }, OnTrue = NewReturnNull(), OnFalse = null });
				FuCallExpr writeCodePointCall = NewMethodCall(resultVar, textWriterWriteCodePointMethod);
				writeCodePointCall.Arguments.Add(NewSymbolReference(cVar));
				switch2.Cases[6].Body.Add(writeCodePointCall);
				switch2.Cases[6].Body.Add(new FuBinaryExpr { Left = NewSymbolReference(offsetField), Op = FuToken.AddAssign, Right = NewLiteralLong(4) });
				switch2.Cases[6].Body.Add(new FuBreak { LoopOrSwitch = switch2 });
				switch2.DefaultBody.Add(NewReturnNull());
				switch_.Cases[2].Body.Add(switch2);
				switch_.Cases[2].Body.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(startOffsetVar), Op = FuToken.Assign, Right = new FuPrefixExpr { Type = this.NIntType, Op = FuToken.Increment, Inner = NewSymbolReference(offsetField) } });
				switch_.Cases[2].Body.Add(new FuBreak { LoopOrSwitch = switch_ });
				switch_.DefaultBody.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				switch_.DefaultBody.Add(new FuBreak { LoopOrSwitch = switch_ });
				whileBlock.Statements.Add(switch_);
				methodBlock.Statements.Add(while_);
				methodBlock.Statements.Add(NewReturnNull());
				jsonParserParseStringMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseStringMethod);
			FuMethod jsonParserSeeDigitMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, this.BoolType, FuId.None, "SeeDigit", false);
			jsonParserSeeDigitMethod.Body = new FuReturn { Value = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = NewOffsetLessInputLength(offsetField, inputLengthField), Op = FuToken.CondAnd, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.GreaterOrEqual, Right = new FuLiteralChar { Type = this.IntType, Value = '0' } } }, Op = FuToken.CondAnd, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.LessOrEqual, Right = new FuLiteralChar { Type = this.IntType, Value = '9' } } } };
			jsonParserClass.Add(jsonParserSeeDigitMethod);
			FuMethod jsonParserParseDigitsMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, this.VoidType, FuId.None, "ParseDigits", true);
			{
				FuBlock methodBlock = new FuBlock();
				FuWhile while_ = new FuWhile { Cond = NewCall(jsonParserSeeDigitMethod), Body = new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment } };
				methodBlock.Statements.Add(while_);
				jsonParserParseDigitsMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseDigitsMethod);
			FuMethod jsonParserParseNumberMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, new FuDynamicPtrType { Nullable = true, Class = jsonNumberClass }, FuId.None, "ParseNumber", true);
			{
				FuBlock methodBlock = new FuBlock();
				FuVar startOffsetVar = FuVar.New(this.NIntType, "startOffset", NewSymbolReference(offsetField));
				methodBlock.Statements.Add(startOffsetVar);
				methodBlock.Add(startOffsetVar);
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '-' } }, OnTrue = new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment }, OnFalse = null });
				methodBlock.Statements.Add(NewIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.IntType, Left = NewSymbolReference(inputField), Op = FuToken.LeftBracket, Right = new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment } }, Op = FuToken.Greater, Right = new FuLiteralChar { Type = this.IntType, Value = '0' } }, OnTrue = NewCall(jsonParserParseDigitsMethod) });
				FuBlock ifBlock = new FuBlock();
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewOffsetLessInputLength(offsetField, inputLengthField), Op = FuToken.CondAnd, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '.' } } }, OnTrue = ifBlock, OnFalse = null });
				ifBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				ifBlock.Statements.Add(NewIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
				ifBlock.Statements.Add(NewCall(jsonParserParseDigitsMethod));
				FuBlock if2Block = new FuBlock();
				methodBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = NewOffsetLessInputLength(offsetField, inputLengthField), Op = FuToken.CondAnd, Right = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.IntType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Or, Right = NewLiteralLong(0x20) }, Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = 'e' } } }, OnTrue = if2Block, OnFalse = null });
				if2Block.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = new FuPrefixExpr { Type = this.NIntType, Op = FuToken.Increment, Inner = NewSymbolReference(offsetField) }, Op = FuToken.Less, Right = NewSymbolReference(inputLengthField) }, Op = FuToken.CondAnd, Right = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '+' } }, Op = FuToken.CondOr, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.Equal, Right = new FuLiteralChar { Type = this.IntType, Value = '-' } } } }, OnTrue = new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment }, OnFalse = null });
				if2Block.Statements.Add(NewIfNotSeeDigitReturnNull(jsonParserSeeDigitMethod));
				if2Block.Statements.Add(NewCall(jsonParserParseDigitsMethod));
				FuVar dVar = FuVar.New(this.DoubleType, "d");
				methodBlock.Statements.Add(dVar);
				methodBlock.Add(dVar);
				FuCallExpr substringCall = NewMethodCall(inputField, stringSubstringMethod);
				substringCall.Arguments.Add(NewSymbolReference(startOffsetVar));
				substringCall.Arguments.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(offsetField), Op = FuToken.Minus, Right = NewSymbolReference(startOffsetVar) });
				FuCallExpr tryParseCall = NewMethodCall(dVar, doubleTryParseMethod);
				tryParseCall.Arguments.Add(substringCall);
				methodBlock.Statements.Add(new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = tryParseCall }, OnTrue = NewReturnNull(), OnFalse = null });
				FuAggregateInitializer init = new FuAggregateInitializer();
				init.Items.Add(new FuBinaryExpr { Left = NewSymbolReference(jsonNumberValueField), Op = FuToken.Assign, Right = NewSymbolReference(dVar) });
				methodBlock.Statements.Add(new FuReturn { Value = new FuPrefixExpr { Type = new FuDynamicPtrType { Class = jsonNumberClass }, Op = FuToken.New, Inner = init } });
				jsonParserParseNumberMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseNumberMethod);
			FuVar sParameter = FuVar.New(this.StringPtrType, "s");
			FuMethod jsonParserParseKeywordMethod = FuMethod.New(jsonParserClass, FuVisibility.Private, FuCallType.Normal, this.BoolType, FuId.None, "ParseKeyword", true, sParameter);
			{
				FuBlock methodBlock = new FuBlock();
				FuBlock foreachBlock = new FuBlock();
				FuForeach loop = new FuForeach { Collection = NewSymbolReference(sParameter), Body = foreachBlock };
				FuVar cVar = FuVar.New(this.IntType, "c");
				loop.Add(cVar);
				foreachBlock.Statements.Add(new FuIf { Cond = new FuBinaryExpr { Type = this.BoolType, Left = new FuBinaryExpr { Type = this.BoolType, Left = new FuPrefixExpr { Type = this.NIntType, Op = FuToken.Increment, Inner = NewSymbolReference(offsetField) }, Op = FuToken.GreaterOrEqual, Right = NewSymbolReference(inputLengthField) }, Op = FuToken.CondOr, Right = new FuBinaryExpr { Type = this.BoolType, Left = NewInputAtOffset(inputField, offsetField), Op = FuToken.NotEqual, Right = NewSymbolReference(cVar) } }, OnTrue = NewReturnFalse(), OnFalse = null });
				methodBlock.Statements.Add(loop);
				methodBlock.Statements.Add(new FuPostfixExpr { Inner = NewSymbolReference(offsetField), Op = FuToken.Increment });
				methodBlock.Statements.Add(NewReturnTrue());
				jsonParserParseKeywordMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseKeywordMethod);
			{
				FuBlock methodBlock = new FuBlock();
				FuSwitch switch_ = new FuSwitch { Value = NewInputAtOffset(inputField, offsetField) };
				AddParseJsonType(switch_, '{', jsonParserParseObjectMethod);
				AddParseJsonType(switch_, '[', jsonParserParseArrayMethod);
				AddParseJsonType(switch_, '"', jsonParserParseStringMethod);
				AddParseJsonType(switch_, '-', jsonParserParseNumberMethod);
				AddParseJsonKeyword(switch_, "true", jsonParserParseKeywordMethod, jsonTrueClass);
				AddParseJsonKeyword(switch_, "false", jsonParserParseKeywordMethod, jsonBooleanClass);
				AddParseJsonKeyword(switch_, "null", jsonParserParseKeywordMethod, jsonNullClass);
				switch_.DefaultBody.Add(NewReturnNull());
				methodBlock.Statements.Add(switch_);
				jsonParserParseElementMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserParseElementMethod);
			jsonParserParseWhitespaceAndElementMethod.Body = new FuReturn { Value = new FuSelectExpr { Cond = NewCall(jsonParserSkipWhitespaceMethod), OnTrue = NewCall(jsonParserParseElementMethod), OnFalse = new FuLiteralNull { Type = this.NullType } } };
			jsonParserClass.Add(jsonParserParseWhitespaceAndElementMethod);
			{
				FuVar sParam = FuVar.New(this.StringPtrType, "s");
				jsonParserTryParseMethod.Parameters.Add(sParam);
				FuBlock methodBlock = new FuBlock();
				methodBlock.Statements.Add(new FuBinaryExpr { Type = this.StringPtrType, Left = NewSymbolReference(inputField), Op = FuToken.Assign, Right = NewSymbolReference(sParam) });
				methodBlock.Statements.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(offsetField), Op = FuToken.Assign, Right = NewLiteralLong(0) });
				methodBlock.Statements.Add(new FuBinaryExpr { Type = this.NIntType, Left = NewSymbolReference(inputLengthField), Op = FuToken.Assign, Right = NewMemberReference(NewSymbolReference(sParam), stringLengthProperty) });
				FuVar resultVar = FuVar.New(new FuDynamicPtrType { Nullable = true, Class = jsonElementClass }, "result", NewCall(jsonParserParseWhitespaceAndElementMethod));
				methodBlock.Statements.Add(resultVar);
				methodBlock.Statements.Add(new FuReturn { Value = new FuSelectExpr { Cond = NewCall(jsonParserSkipWhitespaceMethod), OnTrue = new FuLiteralNull { Type = this.NullType }, OnFalse = NewSymbolReference(resultVar) } });
				jsonParserTryParseMethod.Body = methodBlock;
			}
			jsonParserClass.Add(jsonParserTryParseMethod);
			jsonParserClass.CppFriends.Add("JsonElement");
			Add(jsonParserClass);
			this.JsonClasses[8] = jsonParserClass;
			FuNumericType numericType = new FuNumericType { Id = FuId.NumericType, Name = "numeric" };
			FuFloatingType floatingType = new FuFloatingType { Id = FuId.FloatingType, Name = "float" };
			FuFloatingType floatIntType = new FuFloatingType { Id = FuId.FloatIntType, Name = "float" };
			FuClass mathClass = FuClass.New(FuCallType.Static, FuId.None, "Math");
			mathClass.AddStaticMethod(numericType, FuId.MathAbs, "Abs", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Acos", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Asin", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Atan", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Atan2", FuVar.New(this.DoubleType, "y"), FuVar.New(this.DoubleType, "x"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Cbrt", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatIntType, FuId.MathCeiling, "Ceiling", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(numericType, FuId.MathClamp, "Clamp", FuVar.New(this.DoubleType, "value"), FuVar.New(this.DoubleType, "min"), FuVar.New(this.DoubleType, "max"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Cos", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Cosh", FuVar.New(this.DoubleType, "a"));
			mathClass.Add(NewConstDouble("E", 2.718281828459045));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Exp", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatIntType, FuId.MathMethod, "Floor", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathFusedMultiplyAdd, "FusedMultiplyAdd", FuVar.New(this.DoubleType, "x"), FuVar.New(this.DoubleType, "y"), FuVar.New(this.DoubleType, "z"));
			mathClass.AddStaticMethod(this.BoolType, FuId.MathIsFinite, "IsFinite", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(this.BoolType, FuId.MathIsInfinity, "IsInfinity", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(this.BoolType, FuId.MathIsNaN, "IsNaN", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Log", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathLog2, "Log2", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Log10", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(numericType, FuId.MathMax, "Max", FuVar.New(this.DoubleType, "a"), FuVar.New(this.DoubleType, "b"));
			mathClass.AddStaticMethod(numericType, FuId.MathMin, "Min", FuVar.New(this.DoubleType, "a"), FuVar.New(this.DoubleType, "b"));
			mathClass.Add(FuStaticProperty.New(this.FloatType, FuId.MathNaN, "NaN"));
			mathClass.Add(FuStaticProperty.New(this.FloatType, FuId.MathNegativeInfinity, "NegativeInfinity"));
			mathClass.Add(NewConstDouble("PI", 3.141592653589793));
			mathClass.Add(FuStaticProperty.New(this.FloatType, FuId.MathPositiveInfinity, "PositiveInfinity"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Pow", FuVar.New(this.DoubleType, "x"), FuVar.New(this.DoubleType, "y"));
			mathClass.AddStaticMethod(floatIntType, FuId.MathRound, "Round", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Sin", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Sinh", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathSqrt, "Sqrt", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Tan", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatingType, FuId.MathMethod, "Tanh", FuVar.New(this.DoubleType, "a"));
			mathClass.AddStaticMethod(floatIntType, FuId.MathTruncate, "Truncate", FuVar.New(this.DoubleType, "a"));
			Add(mathClass);
			FuClass lockClass = FuClass.New(FuCallType.Sealed, FuId.LockClass, "Lock");
			Add(lockClass);
			this.LockPtrType.Class = lockClass;
		}

		internal FuType VoidType = new FuType { Id = FuId.VoidType, Name = "void" };

		internal FuType NullType = new FuType { Id = FuId.NullType, Name = "null", Nullable = true };

		FuType TypeParam0 = new FuType { Id = FuId.TypeParam0, Name = "T" };

		FuType TypeParam1 = new FuType { Id = FuId.TypeParam1, Name = "T" };

		internal FuIntegerType IntType = new FuIntegerType { Id = FuId.IntType, Name = "int" };

		FuRangeType UIntType = FuRangeType.New(0, 2147483647);

		internal FuIntegerType NIntType = new FuIntegerType { Id = FuId.NIntType, Name = "nint" };

		internal FuIntegerType LongType = new FuIntegerType { Id = FuId.LongType, Name = "long" };

		internal FuRangeType ByteType = FuRangeType.New(0, 0xff);

		internal FuFloatingType FloatType = new FuFloatingType { Id = FuId.FloatType, Name = "float" };

		internal FuFloatingType DoubleType = new FuFloatingType { Id = FuId.DoubleType, Name = "double" };

		internal FuRangeType CharType = FuRangeType.New(-128, 0xffff);

		internal FuEnum BoolType = new FuEnum { Id = FuId.BoolType, Name = "bool" };

		FuClass StringClass = FuClass.New(FuCallType.Normal, FuId.StringClass, "string");

		internal FuStringType StringPtrType = new FuStringType { Id = FuId.StringPtrType, Name = "string" };

		internal FuStringType StringNullablePtrType = new FuStringType { Id = FuId.StringPtrType, Name = "string", Nullable = true };

		internal FuStringStorageType StringStorageType = new FuStringStorageType { Id = FuId.StringStorageType };

		internal FuType PrintableType = new FuPrintableType { Name = "printable" };

		internal FuClass ArrayPtrClass = FuClass.New(FuCallType.Normal, FuId.ArrayPtrClass, "ArrayPtr", 1);

		internal FuClass ArrayStorageClass = FuClass.New(FuCallType.Normal, FuId.ArrayStorageClass, "ArrayStorage", 1);

		internal FuClass ExceptionClass = FuClass.New(FuCallType.Normal, FuId.ExceptionClass, "Exception");

		internal FuEnum RegexOptionsEnum = null!;

		internal FuReadWriteClassType LockPtrType = new FuReadWriteClassType();

		internal readonly FuClass[] JsonClasses = new FuClass[9];

		internal FuLiteralLong NewLiteralLong(long value, int loc = 0)
		{
			FuType type = value >= -2147483648 && value <= 2147483647 ? FuRangeType.New((int) value, (int) value) : this.LongType;
			return new FuLiteralLong { Loc = loc, Type = type, Value = value };
		}

		internal FuLiteralHex NewLiteralHex(long value, int loc)
		{
			FuType type = value >= -2147483648 && value <= 2147483647 ? FuRangeType.New((int) value, (int) value) : this.LongType;
			return new FuLiteralHex { Loc = loc, Type = type, Value = value };
		}

		internal FuLiteralString NewLiteralString(string value, int loc = 0) => new FuLiteralString { Loc = loc, Type = this.StringPtrType, Value = value };

		internal FuType PromoteIntegerTypes(FuType left, FuType right)
		{
			return left == this.LongType || right == this.LongType ? this.LongType : left == this.NIntType || right == this.NIntType ? this.NIntType : this.IntType;
		}

		internal FuType? PromoteFloatingTypes(FuType left, FuType right)
		{
			if (left.Id == FuId.DoubleType || right.Id == FuId.DoubleType)
				return this.DoubleType;
			if (left.Id == FuId.FloatType || right.Id == FuId.FloatType || left.Id == FuId.FloatIntType || right.Id == FuId.FloatIntType)
				return this.FloatType;
			return null;
		}

		internal FuType PromoteNumericTypes(FuType left, FuType right)
		{
			FuType? result = PromoteFloatingTypes(left, right);
			return result != null ? result! : PromoteIntegerTypes(left, right);
		}

		internal FuEnum NewEnum(bool flags)
		{
			FuEnum enu = flags ? new FuEnumFlags() : new FuEnum();
			enu.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Static, enu, FuId.EnumFromInt, "FromInt", false, FuVar.New(this.IntType, "value")));
			enu.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.IntType, FuId.EnumToInt, "ToInt", false));
			if (flags)
				enu.Add(FuMethod.New(null, FuVisibility.Public, FuCallType.Normal, this.BoolType, FuId.EnumHasFlag, "HasFlag", false, FuVar.New(enu, "flag")));
			return enu;
		}

		FuClass AddCollection(FuId id, string name, int typeParameterCount, FuId clearId, FuId countId)
		{
			FuClass result = FuClass.New(FuCallType.Normal, id, name, typeParameterCount);
			result.AddMethod(this.VoidType, clearId, "Clear", true);
			result.Add(FuProperty.New(this.NIntType, countId, "Count"));
			Add(result);
			return result;
		}

		void AddSet(FuId id, string name, FuId addId, FuId clearId, FuId containsId, FuId countId, FuId removeId)
		{
			FuClass set = AddCollection(id, name, 1, clearId, countId);
			set.AddMethod(this.VoidType, addId, "Add", true, FuVar.New(this.TypeParam0, "value"));
			set.AddMethod(this.BoolType, containsId, "Contains", false, FuVar.New(this.TypeParam0, "value"));
			set.AddMethod(this.VoidType, removeId, "Remove", true, FuVar.New(this.TypeParam0, "value"));
		}

		FuClass AddDictionary(FuId id, string name, FuId clearId, FuId containsKeyId, FuId countId, FuId removeId)
		{
			FuClass dict = AddCollection(id, name, 2, clearId, countId);
			dict.Add(FuMethod.New(dict, FuVisibility.FinalValueType, FuCallType.Normal, this.VoidType, FuId.DictionaryAdd, "Add", true, FuVar.New(this.TypeParam0, "key")));
			dict.AddMethod(this.BoolType, containsKeyId, "ContainsKey", false, FuVar.New(this.TypeParam0, "key"));
			dict.AddMethod(this.VoidType, removeId, "Remove", true, FuVar.New(this.TypeParam0, "key"));
			return dict;
		}

		static void AddEnumValue(FuEnum enu, FuConst value)
		{
			value.Type = enu;
			enu.Add(value);
		}

		FuConst NewConstLong(string name, long value)
		{
			FuConst result = new FuConst { Visibility = FuVisibility.Public, Name = name, Value = NewLiteralLong(value), VisitStatus = FuVisitStatus.Done };
			result.Type = result.Value!.Type;
			return result;
		}

		FuConst NewConstDouble(string name, double value) => new FuConst { Visibility = FuVisibility.Public, Name = name, Value = new FuLiteralDouble { Value = value, Type = this.DoubleType }, Type = this.DoubleType, VisitStatus = FuVisitStatus.Done };

		void AddMinMaxValue(FuIntegerType target, long min, long max)
		{
			target.Add(NewConstLong("MinValue", min));
			target.Add(NewConstLong("MaxValue", max));
		}

		FuReturn NewReturnFalse() => new FuReturn { Value = new FuLiteralFalse { Type = this.BoolType } };

		FuReturn NewReturnTrue() => new FuReturn { Value = new FuLiteralTrue { Type = this.BoolType } };

		FuReturn NewReturnNull() => new FuReturn { Value = new FuLiteralNull { Type = this.NullType } };

		void AddFalseMethod(FuClass klass, FuCallType callType, FuId id, string name)
		{
			FuMethod method = FuMethod.New(klass, FuVisibility.Public, callType, this.BoolType, id, name, false);
			method.Body = NewReturnFalse();
			klass.Add(method);
		}

		void AddVirtualAssertFalseMethod(FuClass klass, FuType type, FuId id, string name)
		{
			FuMethod method = FuMethod.New(null, FuVisibility.Public, FuCallType.Virtual, type, id, name, false);
			FuBlock block = new FuBlock();
			block.Statements.Add(new FuAssert { Cond = new FuLiteralFalse { Type = this.BoolType } });
			method.Body = block;
			klass.Add(method);
		}

		void AddOverrideTrueMethod(FuClass klass, string name)
		{
			FuMethod method = FuMethod.New(klass, FuVisibility.Public, FuCallType.Override, this.BoolType, FuId.None, name, false);
			method.Body = NewReturnTrue();
			klass.Add(method);
		}

		static FuSymbolReference NewSymbolReference(FuSymbol symbol) => new FuSymbolReference { Type = symbol.Type, Name = symbol.Name, Symbol = symbol };

		static FuSymbolReference NewMemberReference(FuSymbolReference left, FuSymbol member) => new FuSymbolReference { Left = left, Type = member.Type, Name = member.Name, Symbol = member };

		FuCallExpr NewCall(FuMethod method) => new FuCallExpr { Type = method.Type, Method = NewSymbolReference(method) };

		FuCallExpr NewMethodCall(FuSymbol obj, FuMethod method) => new FuCallExpr { Type = method.Type, Method = NewMemberReference(NewSymbolReference(obj), method) };

		void AddJsonGetMethod(FuClass klass, FuType type, string name, FuField valueField)
		{
			FuMethod method = FuMethod.New(klass, FuVisibility.Public, FuCallType.Override, type, FuId.None, name, false);
			method.Body = new FuReturn { Value = NewSymbolReference(valueField) };
			klass.Add(method);
		}

		FuBinaryExpr NewOffsetLessInputLength(FuSymbol offsetField, FuSymbol inputLengthField) => new FuBinaryExpr { Type = this.BoolType, Left = NewSymbolReference(offsetField), Op = FuToken.Less, Right = NewSymbolReference(inputLengthField) };

		FuBinaryExpr NewInputAtOffset(FuSymbol inputField, FuSymbol offsetField) => new FuBinaryExpr { Type = this.IntType, Left = NewSymbolReference(inputField), Op = FuToken.LeftBracket, Right = NewSymbolReference(offsetField) };

		void AddCaseCharValue(FuCase kase, int value)
		{
			kase.Values.Add(new FuLiteralChar { Type = this.IntType, Value = value });
		}

		FuVar NewDynamicResult(FuClass klass)
		{
			FuDynamicPtrType type = new FuDynamicPtrType { Class = klass };
			return FuVar.New(type, "result", new FuPrefixExpr { Type = type, Op = FuToken.New, Inner = null });
		}

		FuCallExpr NewWriteJsonStringPart(FuField inputField, FuMethod stringSubstringMethod, FuVar startOffsetVar, FuField offsetField, FuVar resultVar, FuMethod textWriterWriteMethod)
		{
			FuCallExpr substringCall = NewMethodCall(inputField, stringSubstringMethod);
			substringCall.Arguments.Add(NewSymbolReference(startOffsetVar));
			substringCall.Arguments.Add(new FuBinaryExpr { Type = this.NIntType, Left = new FuPostfixExpr { Type = this.NIntType, Inner = NewSymbolReference(offsetField), Op = FuToken.Increment }, Op = FuToken.Minus, Right = NewSymbolReference(startOffsetVar) });
			FuCallExpr writeCall = NewMethodCall(resultVar, textWriterWriteMethod);
			writeCall.Arguments.Add(substringCall);
			return writeCall;
		}

		void AddJsonEscape(FuSwitch switch2, int c, FuVar resultVar, FuMethod textWriterWriteCharMethod, FuLiteralLong literal)
		{
			switch2.Cases.Add(new FuCase());
			FuCase kase = switch2.Cases[^1];
			AddCaseCharValue(kase, c);
			FuCallExpr call = NewMethodCall(resultVar, textWriterWriteCharMethod);
			call.Arguments.Add(literal);
			kase.Body.Add(call);
			kase.Body.Add(new FuBreak { LoopOrSwitch = switch2 });
		}

		FuIf NewIfNotSeeDigitReturnNull(FuMethod seeDigitMethod) => new FuIf { Cond = new FuPrefixExpr { Type = this.BoolType, Op = FuToken.ExclamationMark, Inner = NewCall(seeDigitMethod) }, OnTrue = NewReturnNull(), OnFalse = null };

		void AddParseJsonType(FuSwitch switch_, int c, FuMethod method)
		{
			switch_.Cases.Add(new FuCase());
			FuCase kase = switch_.Cases[^1];
			AddCaseCharValue(kase, c);
			if (c == '-') {
				for (c = '0'; c <= '9'; c++)
					AddCaseCharValue(kase, c);
			}
			kase.Body.Add(new FuReturn { Value = NewCall(method) });
		}

		void AddParseJsonKeyword(FuSwitch switch_, string keyword, FuMethod parseKeywordMethod, FuClass klass)
		{
			switch_.Cases.Add(new FuCase());
			FuCase kase = switch_.Cases[^1];
			AddCaseCharValue(kase, keyword[0]);
			FuCallExpr call = NewCall(parseKeywordMethod);
			call.Arguments.Add(NewLiteralString(keyword.Substring(1)));
			kase.Body.Add(new FuReturn { Value = new FuSelectExpr { Cond = call, OnTrue = new FuPrefixExpr { Type = new FuDynamicPtrType { Class = klass }, Op = FuToken.New, Inner = null }, OnFalse = new FuLiteralNull { Type = this.NullType } } });
		}

		public static FuSystem New() => new FuSystem();
	}

	class FuSourceFile
	{

		internal string Filename = null!;

		internal int Line;
	}

	public class FuProgram : FuScope
	{

		internal FuSystem System = null!;

		internal readonly List<string> TopLevelNatives = new List<string>();

		internal readonly List<FuClass> Classes = new List<FuClass>();

		internal FuMethod? Main = null;

		internal readonly SortedDictionary<string, List<byte>> Resources = new SortedDictionary<string, List<byte>>();

		internal bool RegexOptionsEnum = false;

		internal readonly List<int> LineLocs = new List<int>();

		internal readonly List<FuSourceFile> SourceFiles = new List<FuSourceFile>();

		public void Init(FuScope parent, FuSystem system, FuParserHost host)
		{
			this.Parent = parent;
			this.System = system;
			host.Program = this;
		}

		internal int GetLine(int loc)
		{
			int l = 0;
			int r = this.LineLocs.Count - 1;
			while (l < r) {
				int m = (l + r + 1) >> 1;
				if (loc < this.LineLocs[m])
					r = m - 1;
				else
					l = m;
			}
			return l;
		}

		internal FuSourceFile GetSourceFile(int line)
		{
			int l = 0;
			int r = this.SourceFiles.Count - 1;
			while (l < r) {
				int m = (l + r + 1) >> 1;
				if (line < this.SourceFiles[m].Line)
					r = m - 1;
				else
					l = m;
			}
			return this.SourceFiles[l];
		}

		public List<int> FindImplementations(FuSymbol? symbol)
		{
			List<int> locs = new List<int>();
			switch (symbol) {
			case null:
				break;
			case FuClass klass:
				foreach (FuClass subclass in this.Classes) {
					if (subclass.Loc > 0 && klass.IsSameOrBaseOf(subclass))
						locs.Add(subclass.Loc);
				}
				break;
			case FuMethod:
				FuClass methodClass = (FuClass) symbol!.Parent!;
				foreach (FuClass subclass in this.Classes) {
					if (methodClass.IsSameOrBaseOf(subclass) && subclass.Contains(symbol!)) {
						int loc = subclass.TryLookup(symbol!.Name, false)!.Loc;
						if (loc > 0)
							locs.Add(loc);
					}
				}
				break;
			default:
				if (symbol!.Loc > 0)
					locs.Add(symbol!.Loc);
				break;
			}
			return locs;
		}
	}

	public class FuParser : FuLexer
	{

		string? XcrementParent = null;

		FuLoop? CurrentLoop = null;

		FuCondCompletionStatement? CurrentLoopOrSwitch = null;

		string FindNameFilename = null!;

		int FindNameLine = -1;

		int FindNameColumn;

		FuName? FoundName = null;

		public void FindName(string filename, int line, int column)
		{
			this.FindNameFilename = filename;
			this.FindNameLine = line;
			this.FindNameColumn = column;
			this.FoundName = null;
		}

		public FuSymbol? GetFoundDefinition() => this.FoundName == null ? null : this.FoundName!.GetSymbol();

		bool DocParseLine(FuDocPara para)
		{
			if (para.Children.Count > 0)
				para.Children.Add(new FuDocLine());
			this.LexemeOffset = this.CharOffset;
			for (int lastNonWhitespace = 0;;) {
				switch (PeekChar()) {
				case -1:
				case '\n':
				case '\r':
					para.Children.Add(new FuDocText { Text = GetLexeme() });
					return lastNonWhitespace == '.';
				case '\t':
				case ' ':
					ReadChar();
					break;
				case '`':
					if (this.CharOffset > this.LexemeOffset)
						para.Children.Add(new FuDocText { Text = GetLexeme() });
					ReadChar();
					this.LexemeOffset = this.CharOffset;
					for (;;) {
						int c = PeekChar();
						if (c == '`') {
							para.Children.Add(new FuDocCode { Text = GetLexeme() });
							ReadChar();
							break;
						}
						if (c < 0 || c == '\n') {
							ReportError("Unterminated code in documentation comment");
							break;
						}
						ReadChar();
					}
					this.LexemeOffset = this.CharOffset;
					lastNonWhitespace = '`';
					break;
				default:
					lastNonWhitespace = ReadChar();
					break;
				}
			}
		}

		void DocParsePara(FuDocPara para)
		{
			do {
				DocParseLine(para);
				NextToken();
			}
			while (See(FuToken.DocRegular));
		}

		FuCodeDoc? ParseDoc()
		{
			if (!See(FuToken.DocRegular))
				return null;
			FuCodeDoc doc = new FuCodeDoc();
			bool period;
			do {
				period = DocParseLine(doc.Summary);
				NextToken();
			}
			while (!period && See(FuToken.DocRegular));
			for (;;) {
				switch (this.CurrentToken) {
				case FuToken.DocRegular:
					FuDocPara para = new FuDocPara();
					DocParsePara(para);
					doc.Details.Add(para);
					break;
				case FuToken.DocBullet:
					FuDocList list = new FuDocList();
					do {
						list.Items.Add(new FuDocPara());
						DocParsePara(list.Items[^1]);
					}
					while (See(FuToken.DocBullet));
					doc.Details.Add(list);
					break;
				case FuToken.DocBlank:
					NextToken();
					break;
				default:
					return doc;
				}
			}
		}

		void CheckXcrementParent()
		{
			if (this.XcrementParent != null) {
				string op = See(FuToken.Increment) ? "++" : "--";
				ReportError($"{op} not allowed on the right side of {this.XcrementParent}");
			}
		}

		FuLiteralDouble ParseDouble()
		{
			double d;
			if (!double.TryParse(GetLexeme().Replace("_", ""), out d))
				ReportError("Invalid floating-point number");
			FuLiteralDouble result = new FuLiteralDouble { Loc = this.TokenLoc, Type = this.Host.Program.System.DoubleType, Value = d };
			NextToken();
			return result;
		}

		bool SeeDigit()
		{
			int c = PeekChar();
			return c >= '0' && c <= '9';
		}

		FuInterpolatedString ParseInterpolatedString()
		{
			FuInterpolatedString result = new FuInterpolatedString { Loc = this.TokenLoc };
			do {
				string prefix = this.StringValue;
				NextToken();
				FuExpr arg = ParseExpr();
				FuExpr width = Eat(FuToken.Comma) ? ParseExpr() : null!;
				int format = ' ';
				int precision = -1;
				if (See(FuToken.Colon)) {
					format = ReadChar();
					if (SeeDigit()) {
						precision = ReadChar() - '0';
						if (SeeDigit())
							precision = precision * 10 + ReadChar() - '0';
					}
					NextToken();
				}
				result.AddPart(prefix, arg, width, format, precision);
				Check(FuToken.RightBrace);
			}
			while (ReadString(true) == FuToken.InterpolatedString);
			result.Suffix = this.StringValue;
			NextToken();
			return result;
		}

		FuExpr ParseParenthesized()
		{
			Expect(FuToken.LeftParenthesis);
			FuExpr result = ParseExpr();
			Expect(FuToken.RightParenthesis);
			return result;
		}

		bool IsFindName()
		{
			FuSourceFile file = this.Host.Program.SourceFiles[^1];
			if (this.Host.Program.LineLocs.Count - file.Line - 1 == this.FindNameLine && file.Filename == this.FindNameFilename) {
				int loc = this.Host.Program.LineLocs[^1] + this.FindNameColumn;
				return loc >= this.TokenLoc && loc <= this.Loc;
			}
			return false;
		}

		bool ParseName(FuName result)
		{
			if (IsFindName())
				this.FoundName = result;
			result.Loc = this.TokenLoc;
			result.Name = this.StringValue;
			return Expect(FuToken.Id);
		}

		void ParseCollection(List<FuExpr> result, FuToken closing)
		{
			if (!See(closing)) {
				do
					result.Add(ParseExpr());
				while (Eat(FuToken.Comma));
			}
			ExpectOrSkip(closing);
		}

		FuExpr ParsePrimaryExpr(bool type = false, bool new_ = false)
		{
			FuExpr? result;
			switch (this.CurrentToken) {
			case FuToken.Increment:
			case FuToken.Decrement:
				CheckXcrementParent();
				return new FuPrefixExpr { Loc = this.TokenLoc, Op = NextToken(), Inner = ParsePrimaryExpr() };
			case FuToken.Minus:
			case FuToken.Tilde:
			case FuToken.ExclamationMark:
				return new FuPrefixExpr { Loc = this.TokenLoc, Op = NextToken(), Inner = ParsePrimaryExpr() };
			case FuToken.New:
				FuPrefixExpr newResult = new FuPrefixExpr { Loc = this.TokenLoc, Op = NextToken() };
				result = ParsePrimaryExpr(true, true);
				if (Eat(FuToken.LeftBrace))
					result = new FuBinaryExpr { Loc = this.TokenLoc, Left = result!, Op = FuToken.LeftBrace, Right = ParseObjectLiteral() };
				newResult.Inner = result;
				result = newResult;
				break;
			case FuToken.LiteralLong:
				result = this.Host.Program.System.NewLiteralLong(this.LongValue, this.TokenLoc);
				NextToken();
				break;
			case FuToken.LiteralHex:
				result = this.Host.Program.System.NewLiteralHex(this.LongValue, this.TokenLoc);
				NextToken();
				break;
			case FuToken.LiteralDouble:
				result = ParseDouble();
				break;
			case FuToken.LiteralChar:
				result = FuLiteralChar.New((int) this.LongValue, this.TokenLoc);
				NextToken();
				break;
			case FuToken.LiteralString:
				result = this.Host.Program.System.NewLiteralString(this.StringValue, this.TokenLoc);
				NextToken();
				break;
			case FuToken.False:
				result = new FuLiteralFalse { Loc = this.TokenLoc, Type = this.Host.Program.System.BoolType };
				NextToken();
				break;
			case FuToken.True:
				result = new FuLiteralTrue { Loc = this.TokenLoc, Type = this.Host.Program.System.BoolType };
				NextToken();
				break;
			case FuToken.Null:
				result = new FuLiteralNull { Loc = this.TokenLoc, Type = this.Host.Program.System.NullType };
				NextToken();
				break;
			case FuToken.InterpolatedString:
				result = ParseInterpolatedString();
				break;
			case FuToken.LeftParenthesis:
				result = ParseParenthesized();
				break;
			case FuToken.Id:
				FuSymbolReference symbol = new FuSymbolReference();
				ParseName(symbol);
				if (Eat(FuToken.FatArrow)) {
					FuLambdaExpr lambda = new FuLambdaExpr { Loc = symbol.Loc };
					lambda.Add(FuVar.New(null, symbol.Name));
					lambda.Body = ParseExpr();
					return lambda;
				}
				if (type && Eat(FuToken.Less)) {
					FuAggregateInitializer typeArgs = new FuAggregateInitializer { Loc = this.TokenLoc };
					bool saveTypeArg = this.ParsingTypeArg;
					this.ParsingTypeArg = true;
					do
						typeArgs.Items.Add(ParseType());
					while (Eat(FuToken.Comma));
					Expect(FuToken.RightAngle);
					this.ParsingTypeArg = saveTypeArg;
					symbol.Left = typeArgs;
				}
				result = symbol;
				break;
			case FuToken.Resource:
				int loc = this.TokenLoc;
				NextToken();
				if (Eat(FuToken.Less) && this.StringValue == "byte" && Eat(FuToken.Id) && Eat(FuToken.LeftBracket) && Eat(FuToken.RightBracket) && Eat(FuToken.Greater))
					result = new FuPrefixExpr { Loc = loc, Op = FuToken.Resource, Inner = ParseParenthesized() };
				else {
					ReportError("Expected 'resource<byte[]>'");
					result = null;
				}
				break;
			default:
				ReportError("Invalid expression");
				result = null;
				break;
			}
			for (;;) {
				switch (this.CurrentToken) {
				case FuToken.Dot:
					if (new_)
						return result!;
					NextToken();
					FuSymbolReference path = new FuSymbolReference { Left = result };
					ParseName(path);
					result = path;
					break;
				case FuToken.LeftParenthesis:
					NextToken();
					if (result is FuSymbolReference method) {
						FuCallExpr call = new FuCallExpr { Loc = this.TokenLoc, Method = method };
						ParseCollection(call.Arguments, FuToken.RightParenthesis);
						result = call;
					}
					else
						ReportError("Expected a method");
					break;
				case FuToken.LeftBracket:
					result = new FuBinaryExpr { Loc = this.TokenLoc, Left = result!, Op = NextToken(), Right = See(FuToken.RightBracket) ? null : ParseExpr() };
					Expect(FuToken.RightBracket);
					break;
				case FuToken.Increment:
				case FuToken.Decrement:
					CheckXcrementParent();
					result = new FuPostfixExpr { Loc = this.TokenLoc, Inner = result, Op = NextToken() };
					break;
				case FuToken.ExclamationMark:
				case FuToken.Hash:
					result = new FuPostfixExpr { Loc = this.TokenLoc, Inner = result, Op = NextToken() };
					break;
				case FuToken.QuestionMark:
					if (!type)
						return result!;
					result = new FuPostfixExpr { Loc = this.TokenLoc, Inner = result, Op = NextToken() };
					break;
				default:
					return result!;
				}
			}
		}

		FuExpr ParseMulExpr()
		{
			FuExpr left = ParsePrimaryExpr();
			for (;;) {
				switch (this.CurrentToken) {
				case FuToken.Asterisk:
				case FuToken.Slash:
				case FuToken.Mod:
					left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParsePrimaryExpr() };
					break;
				default:
					return left;
				}
			}
		}

		FuExpr ParseAddExpr()
		{
			FuExpr left = ParseMulExpr();
			while (See(FuToken.Plus) || See(FuToken.Minus))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseMulExpr() };
			return left;
		}

		FuExpr ParseShiftExpr()
		{
			FuExpr left = ParseAddExpr();
			while (See(FuToken.ShiftLeft) || See(FuToken.ShiftRight))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseAddExpr() };
			return left;
		}

		FuExpr ParseRelExpr()
		{
			FuExpr left = ParseShiftExpr();
			for (;;) {
				switch (this.CurrentToken) {
				case FuToken.Less:
				case FuToken.LessOrEqual:
				case FuToken.Greater:
				case FuToken.GreaterOrEqual:
					left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseShiftExpr() };
					break;
				case FuToken.Is:
					FuBinaryExpr isExpr = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParsePrimaryExpr() };
					if (See(FuToken.Id)) {
						FuVar def = ParseVar(isExpr.Right!, false);
						def.IsAssigned = true;
						isExpr.Right = def;
					}
					return isExpr;
				default:
					return left;
				}
			}
		}

		FuExpr ParseEqualityExpr()
		{
			FuExpr left = ParseRelExpr();
			while (See(FuToken.Equal) || See(FuToken.NotEqual))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseRelExpr() };
			return left;
		}

		FuExpr ParseAndExpr()
		{
			FuExpr left = ParseEqualityExpr();
			while (See(FuToken.And))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseEqualityExpr() };
			return left;
		}

		FuExpr ParseXorExpr()
		{
			FuExpr left = ParseAndExpr();
			while (See(FuToken.Xor))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseAndExpr() };
			return left;
		}

		FuExpr ParseOrExpr()
		{
			FuExpr left = ParseXorExpr();
			while (See(FuToken.Or))
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseXorExpr() };
			return left;
		}

		FuExpr ParseCondAndExpr()
		{
			FuExpr left = ParseOrExpr();
			while (See(FuToken.CondAnd)) {
				string saveXcrementParent = this.XcrementParent!;
				this.XcrementParent = "&&";
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseOrExpr() };
				this.XcrementParent = saveXcrementParent;
			}
			return left;
		}

		FuExpr ParseCondOrExpr()
		{
			FuExpr left = ParseCondAndExpr();
			while (See(FuToken.CondOr)) {
				string saveXcrementParent = this.XcrementParent!;
				this.XcrementParent = "||";
				left = new FuBinaryExpr { Loc = this.TokenLoc, Left = left, Op = NextToken(), Right = ParseCondAndExpr() };
				this.XcrementParent = saveXcrementParent;
			}
			return left;
		}

		FuExpr ParseExpr()
		{
			FuExpr left = ParseCondOrExpr();
			if (See(FuToken.QuestionMark)) {
				FuSelectExpr result = new FuSelectExpr { Loc = this.TokenLoc, Cond = left };
				NextToken();
				string saveXcrementParent = this.XcrementParent!;
				this.XcrementParent = "?";
				result.OnTrue = ParseExpr();
				Expect(FuToken.Colon);
				result.OnFalse = ParseExpr();
				this.XcrementParent = saveXcrementParent;
				return result;
			}
			return left;
		}

		FuExpr ParseType() => ParsePrimaryExpr(true);

		FuExpr ParseConstInitializer()
		{
			if (Eat(FuToken.LeftBrace)) {
				FuAggregateInitializer result = new FuAggregateInitializer { Loc = this.TokenLoc };
				ParseCollection(result.Items, FuToken.RightBrace);
				return result;
			}
			return ParseExpr();
		}

		FuAggregateInitializer ParseObjectLiteral()
		{
			FuAggregateInitializer result = new FuAggregateInitializer { Loc = this.TokenLoc };
			do {
				int loc = this.TokenLoc;
				FuSymbolReference field = new FuSymbolReference();
				ParseName(field);
				Expect(FuToken.Assign);
				result.Items.Add(new FuBinaryExpr { Loc = loc, Left = field, Op = FuToken.Assign, Right = ParseExpr() });
			}
			while (Eat(FuToken.Comma));
			Expect(FuToken.RightBrace);
			return result;
		}

		FuExpr? ParseInitializer()
		{
			if (!Eat(FuToken.Assign))
				return null;
			if (Eat(FuToken.LeftBrace))
				return ParseObjectLiteral();
			return ParseExpr();
		}

		void AddSymbol(FuScope scope, FuSymbol symbol)
		{
			if (scope.Contains(symbol))
				this.Host.ReportStatementError(symbol, "Duplicate symbol");
			else
				scope.Add(symbol);
		}

		FuVar ParseVar(FuExpr type, bool initializer)
		{
			FuVar result = new FuVar { TypeExpr = type };
			ParseName(result);
			result.Value = initializer ? ParseInitializer() : null;
			return result;
		}

		FuConst ParseConst(FuVisibility visibility)
		{
			Expect(FuToken.Const);
			FuConst konst = new FuConst { Visibility = visibility, TypeExpr = ParseType(), VisitStatus = FuVisitStatus.NotYet };
			ParseName(konst);
			Expect(FuToken.Assign);
			konst.Value = ParseConstInitializer();
			CloseMember(FuToken.Semicolon, konst);
			return konst;
		}

		FuExpr ParseAssign(bool allowVar, bool needSideEffect)
		{
			FuExpr? left = allowVar ? ParseType() : ParseExpr();
			switch (this.CurrentToken) {
			case FuToken.Assign:
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				return new FuBinaryExpr { Loc = this.TokenLoc, Left = left!, Op = NextToken(), Right = ParseAssign(false, false) };
			case FuToken.Id:
				if (allowVar)
					return ParseVar(left!, true);
				break;
			default:
				break;
			}
			if (needSideEffect && left != null && !left!.HasSideEffect())
				ReportError("Useless expression");
			return left!;
		}

		FuBlock ParseBlock(FuMethodBase? method)
		{
			FuBlock result = new FuBlock { Loc = this.TokenLoc };
			Expect(FuToken.LeftBrace);
			while (!See(FuToken.RightBrace) && !See(FuToken.EndOfFile))
				result.Statements.Add(ParseStatement());
			CloseMember(FuToken.RightBrace, method);
			return result;
		}

		FuAssert ParseAssert()
		{
			FuAssert result = new FuAssert { Loc = this.TokenLoc };
			Expect(FuToken.Assert);
			result.Cond = ParseExpr();
			if (Eat(FuToken.Comma))
				result.Message = ParseExpr();
			Expect(FuToken.Semicolon);
			return result;
		}

		FuBreak ParseBreak()
		{
			if (this.CurrentLoopOrSwitch == null)
				ReportError("'break' outside loop or 'switch'");
			FuBreak result = new FuBreak { Loc = this.TokenLoc, LoopOrSwitch = this.CurrentLoopOrSwitch! };
			Expect(FuToken.Break);
			Expect(FuToken.Semicolon);
			if (this.CurrentLoopOrSwitch is FuLoop loop)
				loop.HasBreak = true;
			return result;
		}

		FuContinue ParseContinue()
		{
			if (this.CurrentLoop == null)
				ReportError("'continue' outside loop");
			FuContinue result = new FuContinue { Loc = this.TokenLoc, Loop = this.CurrentLoop! };
			Expect(FuToken.Continue);
			Expect(FuToken.Semicolon);
			return result;
		}

		void ParseLoopBody(FuLoop loop)
		{
			FuLoop outerLoop = this.CurrentLoop!;
			FuCondCompletionStatement outerLoopOrSwitch = this.CurrentLoopOrSwitch!;
			this.CurrentLoop = loop;
			this.CurrentLoopOrSwitch = loop;
			loop.Body = ParseStatement();
			this.CurrentLoopOrSwitch = outerLoopOrSwitch;
			this.CurrentLoop = outerLoop;
		}

		FuDoWhile ParseDoWhile()
		{
			FuDoWhile result = new FuDoWhile { Loc = this.TokenLoc };
			Expect(FuToken.Do);
			ParseLoopBody(result);
			Expect(FuToken.While);
			result.Cond = ParseParenthesized();
			Expect(FuToken.Semicolon);
			return result;
		}

		FuFor ParseFor()
		{
			FuFor result = new FuFor { Loc = this.TokenLoc };
			Expect(FuToken.For);
			Expect(FuToken.LeftParenthesis);
			if (!See(FuToken.Semicolon))
				result.Init = ParseAssign(true, true);
			Expect(FuToken.Semicolon);
			if (!See(FuToken.Semicolon))
				result.Cond = ParseExpr();
			Expect(FuToken.Semicolon);
			if (!See(FuToken.RightParenthesis))
				result.Advance = ParseAssign(false, true);
			Expect(FuToken.RightParenthesis);
			ParseLoopBody(result);
			return result;
		}

		void ParseForeachIterator(FuForeach result)
		{
			AddSymbol(result, ParseVar(ParseType(), false));
		}

		FuForeach ParseForeach()
		{
			FuForeach result = new FuForeach { Loc = this.TokenLoc };
			Expect(FuToken.Foreach);
			Expect(FuToken.LeftParenthesis);
			if (Eat(FuToken.LeftParenthesis)) {
				ParseForeachIterator(result);
				Expect(FuToken.Comma);
				ParseForeachIterator(result);
				Expect(FuToken.RightParenthesis);
			}
			else
				ParseForeachIterator(result);
			Expect(FuToken.In);
			result.Collection = ParseExpr();
			Expect(FuToken.RightParenthesis);
			ParseLoopBody(result);
			return result;
		}

		FuIf ParseIf()
		{
			FuIf result = new FuIf { Loc = this.TokenLoc };
			Expect(FuToken.If);
			result.Cond = ParseParenthesized();
			result.OnTrue = ParseStatement();
			if (Eat(FuToken.Else))
				result.OnFalse = ParseStatement();
			return result;
		}

		FuLock ParseLock()
		{
			FuLock result = new FuLock { Loc = this.TokenLoc };
			Expect(FuToken.Lock_);
			result.Lock = ParseParenthesized();
			result.Body = ParseStatement();
			return result;
		}

		FuNative ParseNative()
		{
			FuNative result = new FuNative { Loc = this.TokenLoc };
			Expect(FuToken.Native);
			if (See(FuToken.LiteralString))
				result.Content = this.StringValue;
			else {
				int offset = this.CharOffset;
				this.ParsingNative = true;
				Expect(FuToken.LeftBrace);
				int nesting = 1;
				for (;;) {
					if (See(FuToken.EndOfFile)) {
						this.ParsingNative = false;
						Expect(FuToken.RightBrace);
						return result;
					}
					if (See(FuToken.LeftBrace))
						nesting++;
					else if (See(FuToken.RightBrace)) {
						if (--nesting == 0)
							break;
					}
					NextToken();
				}
				this.ParsingNative = false;
				Debug.Assert(this.Input[this.CharOffset - 1] == '}');
				result.Content = Encoding.UTF8.GetString(this.Input, offset, this.CharOffset - 1 - offset);
			}
			NextToken();
			return result;
		}

		int GetCurrentLine() => this.Host.Program.LineLocs.Count - this.Host.Program.SourceFiles[^1].Line - 1;

		int GetTokenColumn() => this.TokenLoc - this.Host.Program.LineLocs[^1];

		void SetMemberEnd(FuMember member)
		{
			member.EndLine = GetCurrentLine();
			member.EndColumn = this.Loc - this.Host.Program.LineLocs[^1];
		}

		void CloseMember(FuToken expected, FuMember? member)
		{
			if (member != null)
				SetMemberEnd(member!);
			Expect(expected);
		}

		void CloseContainer(FuContainerType type)
		{
			type.EndLine = GetCurrentLine();
			type.EndColumn = this.Loc - this.Host.Program.LineLocs[^1];
			Expect(FuToken.RightBrace);
		}

		FuReturn ParseReturn(FuMethod? method)
		{
			FuReturn result = new FuReturn { Loc = this.TokenLoc };
			NextToken();
			if (!See(FuToken.Semicolon))
				result.Value = ParseExpr();
			CloseMember(FuToken.Semicolon, method);
			return result;
		}

		FuSwitch ParseSwitch()
		{
			FuSwitch result = new FuSwitch { Loc = this.TokenLoc };
			Expect(FuToken.Switch);
			result.Value = ParseParenthesized();
			Expect(FuToken.LeftBrace);
			FuCondCompletionStatement outerLoopOrSwitch = this.CurrentLoopOrSwitch!;
			this.CurrentLoopOrSwitch = result;
			while (Eat(FuToken.Case)) {
				result.Cases.Add(new FuCase());
				FuCase kase = result.Cases[^1];
				do {
					FuExpr expr = ParseExpr();
					if (See(FuToken.Id))
						expr = ParseVar(expr, false);
					if (Eat(FuToken.When))
						expr = new FuBinaryExpr { Loc = this.TokenLoc, Left = expr, Op = FuToken.When, Right = ParseExpr() };
					kase.Values.Add(expr);
					Expect(FuToken.Colon);
				}
				while (Eat(FuToken.Case));
				if (See(FuToken.Default)) {
					ReportError("Please remove 'case' before 'default'");
					break;
				}
				while (!See(FuToken.EndOfFile)) {
					kase.Body.Add(ParseStatement());
					switch (this.CurrentToken) {
					case FuToken.RightBrace:
					case FuToken.Case:
					case FuToken.Default:
						break;
					default:
						continue;
					}
					break;
				}
			}
			if (result.Cases.Count == 0)
				ReportError("Switch with no cases");
			if (Eat(FuToken.Default)) {
				Expect(FuToken.Colon);
				do {
					if (See(FuToken.EndOfFile))
						break;
					result.DefaultBody.Add(ParseStatement());
				}
				while (!See(FuToken.RightBrace));
			}
			Expect(FuToken.RightBrace);
			this.CurrentLoopOrSwitch = outerLoopOrSwitch;
			return result;
		}

		FuThrow ParseThrow()
		{
			FuThrow result = new FuThrow { Loc = this.TokenLoc };
			Expect(FuToken.Throw);
			result.Class = new FuSymbolReference();
			ParseName(result.Class);
			ExpectOrSkip(FuToken.LeftParenthesis);
			result.Message = See(FuToken.RightParenthesis) ? null : ParseExpr();
			Expect(FuToken.RightParenthesis);
			Expect(FuToken.Semicolon);
			return result;
		}

		FuWhile ParseWhile()
		{
			FuWhile result = new FuWhile { Loc = this.TokenLoc };
			Expect(FuToken.While);
			result.Cond = ParseParenthesized();
			ParseLoopBody(result);
			return result;
		}

		FuStatement ParseStatement()
		{
			switch (this.CurrentToken) {
			case FuToken.LeftBrace:
				return ParseBlock(null);
			case FuToken.Assert:
				return ParseAssert();
			case FuToken.Break:
				return ParseBreak();
			case FuToken.Const:
				return ParseConst(FuVisibility.Private);
			case FuToken.Continue:
				return ParseContinue();
			case FuToken.Do:
				return ParseDoWhile();
			case FuToken.For:
				return ParseFor();
			case FuToken.Foreach:
				return ParseForeach();
			case FuToken.If:
				return ParseIf();
			case FuToken.Lock_:
				return ParseLock();
			case FuToken.Native:
				return ParseNative();
			case FuToken.Return:
				return ParseReturn(null);
			case FuToken.Switch:
				return ParseSwitch();
			case FuToken.Throw:
				return ParseThrow();
			case FuToken.While:
				return ParseWhile();
			default:
				FuExpr expr = ParseAssign(true, true);
				Expect(FuToken.Semicolon);
				return expr;
			}
		}

		FuCallType ParseCallType()
		{
			switch (this.CurrentToken) {
			case FuToken.Static:
				NextToken();
				return FuCallType.Static;
			case FuToken.Abstract:
				NextToken();
				return FuCallType.Abstract;
			case FuToken.Virtual:
				NextToken();
				return FuCallType.Virtual;
			case FuToken.Override:
				NextToken();
				return FuCallType.Override;
			case FuToken.Sealed:
				NextToken();
				return FuCallType.Sealed;
			default:
				return FuCallType.Normal;
			}
		}

		void ParseMethod(FuClass klass, FuMethod method)
		{
			AddSymbol(klass, method);
			method.Parameters.Parent = klass;
			if (method.CallType != FuCallType.Static)
				method.AddThis(klass, Eat(FuToken.ExclamationMark));
			ExpectOrSkip(FuToken.LeftParenthesis);
			if (!See(FuToken.RightParenthesis)) {
				do {
					FuCodeDoc? doc = ParseDoc();
					FuVar param = ParseVar(ParseType(), true);
					param.Documentation = doc;
					AddSymbol(method.Parameters, param);
				}
				while (Eat(FuToken.Comma));
			}
			Expect(FuToken.RightParenthesis);
			FuCodeDoc? throwsDoc = ParseDoc();
			if (Eat(FuToken.Throws)) {
				do {
					FuThrowsDeclaration decl = new FuThrowsDeclaration();
					if (throwsDoc == null)
						decl.Documentation = ParseDoc();
					else if (method.Throws.Count > 0) {
						ReportError("Exception documentation must follow the 'throws' keyword");
						decl.Documentation = null;
					}
					else
						decl.Documentation = throwsDoc;
					ParseName(decl);
					method.Throws.Add(decl);
				}
				while (Eat(FuToken.Comma));
			}
			if (method.CallType == FuCallType.Abstract)
				CloseMember(FuToken.Semicolon, method);
			else if (See(FuToken.FatArrow))
				method.Body = ParseReturn(method);
			else if (Check(FuToken.LeftBrace))
				method.Body = ParseBlock(method);
		}

		void ReportFormerError(int line, int column, int length, string message)
		{
			this.Host.ReportError(this.Host.Program.SourceFiles[^1].Filename, line, column, column + length, message);
		}

		void ReportCallTypeError(int line, int column, string kind, FuCallType callType)
		{
			string callTypeString = FuMethod.CallTypeToString(callType);
			ReportFormerError(line, column, callTypeString.Length, $"{kind} cannot be {callTypeString}");
		}

		void ParseClass(FuCodeDoc doc, int line, int column, bool isPublic, FuCallType callType)
		{
			Expect(FuToken.Class);
			FuClass klass = new FuClass { Documentation = doc, StartLine = line, StartColumn = column, IsPublic = isPublic, CallType = callType };
			if (ParseName(klass))
				AddSymbol(this.Host.Program, klass);
			if (Eat(FuToken.Colon))
				ParseName(klass.BaseClass);
			Expect(FuToken.LeftBrace);
			while (!See(FuToken.RightBrace) && !See(FuToken.EndOfFile)) {
				doc = ParseDoc()!;
				line = GetCurrentLine();
				column = GetTokenColumn();
				FuVisibility visibility;
				switch (this.CurrentToken) {
				case FuToken.Internal:
					visibility = FuVisibility.Internal;
					NextToken();
					break;
				case FuToken.Protected:
					visibility = FuVisibility.Protected;
					NextToken();
					break;
				case FuToken.Public:
					visibility = FuVisibility.Public;
					NextToken();
					break;
				case FuToken.Native:
					klass.AddNative(ParseNative());
					continue;
				default:
					visibility = FuVisibility.Private;
					break;
				}
				if (See(FuToken.Const)) {
					FuConst konst = ParseConst(visibility);
					konst.StartLine = line;
					konst.StartColumn = column;
					konst.Documentation = doc;
					AddSymbol(klass, konst);
					continue;
				}
				int callTypeLine = GetCurrentLine();
				int callTypeColumn = GetTokenColumn();
				callType = ParseCallType();
				bool foundName = IsFindName();
				FuExpr type = Eat(FuToken.Void) ? this.Host.Program.System.VoidType : ParseType();
				if (See(FuToken.LeftBrace) && type is FuCallExpr call) {
					if (call.Method.Name != klass.Name)
						ReportError("Method with no return type");
					else {
						if (klass.CallType == FuCallType.Static)
							ReportError("Constructor in a static class");
						if (callType != FuCallType.Normal)
							ReportCallTypeError(callTypeLine, callTypeColumn, "Constructor", callType);
						if (call.Arguments.Count != 0)
							ReportError("Constructor parameters not supported");
						if (klass.Constructor != null)
							ReportError($"Duplicate constructor, already defined in line {this.Host.Program.GetLine(klass.Constructor!.Loc) + 1}");
					}
					if (visibility == FuVisibility.Private)
						visibility = FuVisibility.Internal;
					klass.Constructor = new FuMethodBase { StartLine = line, StartColumn = column, Loc = call.Loc, Documentation = doc, Visibility = visibility, Parent = klass, Type = this.Host.Program.System.VoidType, Name = klass.Name };
					klass.Constructor!.Parameters.Parent = klass;
					klass.Constructor!.AddThis(klass, true);
					klass.Constructor!.Body = ParseBlock(klass.Constructor);
					if (foundName)
						this.FoundName = klass.Constructor;
					continue;
				}
				foundName = IsFindName();
				int loc = this.TokenLoc;
				string name = this.StringValue;
				if (!Expect(FuToken.Id))
					continue;
				if (See(FuToken.LeftParenthesis) || See(FuToken.ExclamationMark)) {
					if (callType == FuCallType.Static || klass.CallType == FuCallType.Abstract) {
					}
					else if (klass.CallType == FuCallType.Static)
						ReportError("Only static methods allowed in a static class");
					else if (callType == FuCallType.Abstract)
						ReportFormerError(callTypeLine, callTypeColumn, 8, "Abstract methods allowed only in an abstract class");
					else if (klass.CallType == FuCallType.Sealed && callType == FuCallType.Virtual)
						ReportFormerError(callTypeLine, callTypeColumn, 7, "Virtual methods disallowed in a sealed class");
					if (visibility == FuVisibility.Private && callType != FuCallType.Static && callType != FuCallType.Normal)
						ReportCallTypeError(callTypeLine, callTypeColumn, "Private method", callType);
					FuMethod method = new FuMethod { StartLine = line, StartColumn = column, Loc = loc, Documentation = doc, Visibility = visibility, CallType = callType, TypeExpr = type, Name = name };
					ParseMethod(klass, method);
					if (foundName)
						this.FoundName = method;
					continue;
				}
				if (callType != FuCallType.Normal)
					ReportCallTypeError(callTypeLine, callTypeColumn, "Field", callType);
				if (type == this.Host.Program.System.VoidType)
					ReportError("Field cannot be void");
				FuField field = new FuField { StartLine = line, StartColumn = column, Loc = loc, Documentation = doc, Visibility = visibility, TypeExpr = type, Name = name, Value = ParseInitializer() };
				AddSymbol(klass, field);
				CloseMember(FuToken.Semicolon, field);
				if (foundName)
					this.FoundName = field;
			}
			CloseContainer(klass);
		}

		void ParseEnum(FuCodeDoc doc, int line, int column, bool isPublic)
		{
			Expect(FuToken.Enum);
			bool flags = Eat(FuToken.Asterisk);
			FuEnum enu = this.Host.Program.System.NewEnum(flags);
			enu.Documentation = doc;
			enu.StartLine = line;
			enu.StartColumn = column;
			enu.IsPublic = isPublic;
			if (ParseName(enu))
				AddSymbol(this.Host.Program, enu);
			Expect(FuToken.LeftBrace);
			do {
				FuConst konst = new FuConst { Visibility = FuVisibility.Public, Documentation = ParseDoc(), Type = enu, VisitStatus = FuVisitStatus.NotYet };
				konst.StartLine = GetCurrentLine();
				konst.StartColumn = GetTokenColumn();
				ParseName(konst);
				if (Eat(FuToken.Assign))
					konst.Value = ParseExpr();
				else if (flags)
					ReportError("enum* symbol must be assigned a value");
				AddSymbol(enu, konst);
				SetMemberEnd(konst);
			}
			while (Eat(FuToken.Comma));
			CloseContainer(enu);
		}

		public void Parse(string filename, byte[] input, int inputLength)
		{
			Open(filename, input, inputLength);
			while (!See(FuToken.EndOfFile)) {
				FuCodeDoc doc = ParseDoc()!;
				int line = GetCurrentLine();
				int column = GetTokenColumn();
				bool isPublic = Eat(FuToken.Public);
				switch (this.CurrentToken) {
				case FuToken.Class:
					ParseClass(doc, line, column, isPublic, FuCallType.Normal);
					break;
				case FuToken.Abstract:
				case FuToken.Sealed:
				case FuToken.Static:
					ParseClass(doc, line, column, isPublic, ParseCallType());
					break;
				case FuToken.Enum:
					ParseEnum(doc, line, column, isPublic);
					break;
				case FuToken.Native:
					this.Host.Program.TopLevelNatives.Add(ParseNative().Content);
					break;
				default:
					ReportError("Expected class or enum");
					NextToken();
					break;
				}
			}
		}
	}

	public abstract class FuConsoleHost : GenHost
	{

		public const string Version = "3.3.10";

		public static void Usage(string app)
		{
			Console.WriteLine($"Usage: {app} [OPTIONS] -o FILE INPUT.fu");
			Console.WriteLine("Options:");
			Console.WriteLine("-o FILE    Write to the specified file, extension determines language");
			Console.WriteLine("-n NAME    Specify C++/C# namespace, Java package or C name prefix");
			Console.WriteLine("-D NAME    Define conditional compilation symbol");
			Console.WriteLine("-r FILE.fu Read the specified source file but don't emit code for it");
			Console.WriteLine("-I DIR     Add directory to resource search path");
			Console.WriteLine("-l LANG    Set target language explicitly:");
			Console.WriteLine("           c, cpp, cs, d, java, js, py, swift, ts, d.ts, cl");
			Console.WriteLine("--help     Display this information");
			Console.WriteLine("--version  Display version information");
		}

		bool Errors = false;

		public bool HasErrors() => this.Errors;

		public void SetErrors(bool value)
		{
			this.Errors = value;
		}

		public override void ReportError(string filename, int line, int startUtf16Column, int endUtf16Column, string message)
		{
			this.Errors = true;
			Console.Error.WriteLine($"{filename}({line + 1}): ERROR: {message}");
		}

		protected abstract string ToDirectory(string path);

		public void Emit(FuProgram program, string lang, string namespace_, string outputFile)
		{
			GenBase gen;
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
				outputFile = ToDirectory(outputFile);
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
				GenTs genTs = new GenTs();
				genTs.WithGenFullCode();
				gen = genTs;
				break;
			case "d.ts":
				gen = new GenTs();
				break;
			case "cl":
				gen = new GenCl();
				break;
			default:
				Console.Error.WriteLine($"fut: ERROR: Unknown language: {lang}");
				SetErrors(true);
				return;
			}
			gen.SetHost(this);
			gen.WriteProgram(program, outputFile, namespace_);
		}
	}

	public abstract class FuSemaHost : FuParserHost
	{

		internal virtual int GetResourceLength(string name, FuPrefixExpr expr) => 0;
	}

	public class FuSema
	{

		FuSemaHost Host = null!;

		FuMethodBase? CurrentMethod = null;

		FuScope? CurrentScope;

		readonly HashSet<FuMethod> CurrentPureMethods = new HashSet<FuMethod>();

		readonly Dictionary<FuVar, FuExpr> CurrentPureArguments = new Dictionary<FuVar, FuExpr>();

		FuType Poison = new FuType { Name = "poison" };

		public void SetHost(FuSemaHost host)
		{
			this.Host = host;
		}

		void ReportError(FuStatement statement, string message)
		{
			this.Host.ReportStatementError(statement, message);
		}

		FuType PoisonError(FuStatement statement, string message)
		{
			ReportError(statement, message);
			return this.Poison;
		}

		void ResolveBase(FuClass klass)
		{
			if (klass.HasBaseClass()) {
				this.CurrentScope = klass;
				if (this.Host.Program.TryLookup(klass.BaseClass.Name, true) is FuClass baseClass) {
					if (klass.IsPublic && !baseClass.IsPublic)
						ReportError(klass.BaseClass, "Public class cannot derive from an internal class");
					klass.BaseClass.Symbol = baseClass;
					baseClass.HasSubclasses = true;
					klass.Parent = baseClass;
				}
				else
					ReportError(klass.BaseClass, $"Base class '{klass.BaseClass.Name}' not found");
			}
			this.Host.Program.Classes.Add(klass);
		}

		void CheckBaseCycle(FuClass klass)
		{
			FuSymbol? hare = klass;
			FuSymbol tortoise = klass;
			do {
				hare = hare!.Parent;
				if (hare == null)
					return;
				if (hare!.Id == FuId.ExceptionClass)
					klass.Id = FuId.ExceptionClass;
				hare = hare!.Parent;
				if (hare == null)
					return;
				if (hare!.Id == FuId.ExceptionClass)
					klass.Id = FuId.ExceptionClass;
				tortoise = tortoise.Parent!;
			}
			while (tortoise != hare);
			this.CurrentScope = klass;
			ReportError(klass, $"Circular inheritance for class '{klass.Name}'");
		}

		static void TakePtr(FuExpr expr)
		{
			if (expr.Type is FuArrayStorageType arrayStg)
				arrayStg.PtrTaken = true;
		}

		bool Coerce(FuExpr expr, FuType type)
		{
			if (expr == this.Poison || type == this.Poison)
				return false;
			if (!type.IsAssignableFrom(expr.Type!)) {
				ReportError(expr, $"Cannot convert '{expr.Type}' to '{type}'");
				return false;
			}
			if (expr is FuPrefixExpr prefix && prefix.Op == FuToken.New && !(type is FuDynamicPtrType)) {
				FuDynamicPtrType newType = (FuDynamicPtrType) expr.Type!;
				string kind = newType.Class.Id == FuId.ArrayPtrClass ? "array" : "object";
				ReportError(expr, $"Dynamically allocated {kind} must be assigned to a '{expr.Type}' reference");
				return false;
			}
			TakePtr(expr);
			return true;
		}

		bool CoercePermanent(FuExpr expr, FuType type)
		{
			if (!Coerce(expr, type))
				return false;
			if (type.Id == FuId.StringPtrType && expr.IsNewString(true)) {
				ReportError(expr, "New string must be assigned to 'string()'");
				return false;
			}
			if (expr is FuCallExpr call && call.Method.Symbol!.Id != FuId.ListLast && expr.Type is FuStorageType && !(type is FuStorageType)) {
				ReportError(expr, $"Returned object must be assigned to '{expr.Type}'");
				return false;
			}
			return true;
		}

		FuExpr VisitInterpolatedString(FuInterpolatedString expr)
		{
			int partsCount = 0;
			string s = "";
			for (int partsIndex = 0; partsIndex < expr.Parts.Count; partsIndex++) {
				FuInterpolatedPart part = expr.Parts[partsIndex];
				s += part.Prefix;
				FuExpr arg = VisitExpr(part.Argument);
				if (Coerce(arg, this.Host.Program.System.PrintableType)) {
					switch (arg.Type) {
					case FuIntegerType:
						switch (part.Format) {
						case ' ':
							if (arg is FuLiteralLong literalLong && part.WidthExpr == null) {
								s += $"{literalLong.Value}";
								continue;
							}
							break;
						case 'D':
						case 'd':
						case 'X':
						case 'x':
							if (part.WidthExpr != null && part.Precision >= 0)
								ReportError(part.WidthExpr!, "Cannot format an integer with both width and precision");
							break;
						case 'U':
						case 'u':
							break;
						default:
							ReportError(arg, "Invalid format");
							break;
						}
						break;
					case FuFloatingType:
						switch (part.Format) {
						case ' ':
						case 'F':
						case 'f':
						case 'E':
						case 'e':
							break;
						default:
							ReportError(arg, "Invalid format");
							break;
						}
						break;
					default:
						if (part.Format != ' ')
							ReportError(arg, "Invalid format");
						else if (arg is FuLiteralString literalString && part.WidthExpr == null) {
							s += literalString.Value;
							continue;
						}
						break;
					}
				}
				FuInterpolatedPart targetPart = expr.Parts[partsCount++];
				targetPart.Prefix = s;
				targetPart.Argument = arg;
				targetPart.WidthExpr = part.WidthExpr;
				targetPart.Width = part.WidthExpr != null ? FoldConstInt(part.WidthExpr!) : 0;
				targetPart.Format = part.Format;
				targetPart.Precision = part.Precision;
				s = "";
			}
			s += expr.Suffix;
			if (partsCount == 0)
				return this.Host.Program.System.NewLiteralString(s, expr.Loc);
			expr.Type = this.Host.Program.System.StringStorageType;
			expr.Parts.RemoveRange(partsCount, expr.Parts.Count - partsCount);
			expr.Suffix = s;
			return expr;
		}

		FuExpr Lookup(FuSymbolReference expr, FuScope scope)
		{
			if (expr.Symbol == null) {
				expr.Symbol = scope.TryLookup(expr.Name, expr.Left == null);
				if (expr.Symbol == null)
					return PoisonError(expr, $"'{expr.Name}' not found");
				expr.Type = expr.Symbol!.Type;
			}
			if (!(scope is FuEnum) && expr.Symbol is FuConst konst) {
				ResolveConst(konst);
				if (konst.Value!.IsConst(false)) {
					if (konst.Type is FuFloatingType && konst.Value is FuLiteralLong intValue)
						return ToLiteralDouble(expr, intValue.Value);
					return konst.Value!;
				}
			}
			return expr;
		}

		void AddCppFriendMain()
		{
			if (this.CurrentMethod != null && this.CurrentMethod!.Id == FuId.Main) {
				FuClass klass = (FuClass) this.CurrentMethod!.Parent!;
				klass.CppFriends.Add(this.CurrentMethod!.Parameters.Count() == 1 ? "int main(int argc, char **argv)" : "int main()");
			}
		}

		FuContainerType GetCurrentContainer()
		{
			for (FuScope? scope = this.CurrentScope; scope != null; scope = scope!.Parent) {
				if (scope is FuContainerType container)
					return container;
			}
			throw new NotImplementedException();
		}

		void AddCppFriend(FuMember member)
		{
			FuContainerType currentContainer = GetCurrentContainer();
			if (member.Parent != currentContainer) {
				FuClass targetClass = (FuClass) member.Parent!;
				targetClass.CppFriends.Add(currentContainer.Name);
			}
			else
				AddCppFriendMain();
		}

		FuExpr VisitSymbolReference(FuSymbolReference expr)
		{
			if (expr.Left == null) {
				FuExpr resolved = Lookup(expr, this.CurrentScope!);
				if (expr.Symbol is FuMember nearMember) {
					if (nearMember.Visibility == FuVisibility.Private && nearMember.Parent is FuClass memberClass) {
						if (memberClass != GetCurrentContainer())
							ReportError(expr, $"Cannot access private member '{expr.Name}'");
						else
							AddCppFriendMain();
					}
					else if (nearMember.Visibility == FuVisibility.Internal)
						AddCppFriend(nearMember);
					if (!nearMember.IsStatic() && (this.CurrentMethod == null || this.CurrentMethod!.IsStatic()))
						ReportError(expr, $"Cannot use instance member '{expr.Name}' from static context");
				}
				if (resolved is FuSymbolReference symbol && symbol.Symbol is FuVar v) {
					if (v.Parent is FuFor loop)
						loop.IsIndVarUsed = true;
					else if (this.CurrentPureArguments.ContainsKey(v))
						return this.CurrentPureArguments[v];
				}
				return resolved;
			}
			FuExpr left = VisitExpr(expr.Left!, true);
			if (left == this.Poison)
				return left;
			FuScope scope;
			bool isBase = left is FuSymbolReference baseSymbol && baseSymbol.Symbol!.Id == FuId.BasePtr;
			if (isBase) {
				if (this.CurrentMethod == null)
					return PoisonError(left, "'base' invalid outside methods");
				if (this.CurrentMethod!.IsStatic())
					return PoisonError(left, "'base' invalid in static context");
				if (!(this.CurrentMethod!.Parent!.Parent is FuClass baseClass))
					return PoisonError(left, "No base class");
				scope = baseClass;
			}
			else if (left is FuSymbolReference leftSymbol && leftSymbol.Symbol is FuScope obj)
				scope = obj;
			else {
				scope = left.Type!;
				if (scope is FuClassType klass)
					scope = klass.Class;
			}
			FuExpr result = Lookup(expr, scope);
			if (expr.Symbol is FuMember member) {
				switch (member.Visibility) {
				case FuVisibility.Private:
					if (member.Parent != this.CurrentMethod!.Parent || this.CurrentMethod!.Parent != scope)
						ReportError(expr, $"Cannot access private member '{expr.Name}'");
					else
						AddCppFriendMain();
					break;
				case FuVisibility.Internal:
					AddCppFriend(member);
					break;
				case FuVisibility.Protected:
					if (isBase)
						break;
					FuClass currentClass = (FuClass) this.CurrentMethod!.Parent!;
					FuClass scopeClass = (FuClass) scope;
					if (!currentClass.IsSameOrBaseOf(scopeClass))
						ReportError(expr, $"Cannot access protected member '{expr.Name}'");
					break;
				case FuVisibility.NumericElementType:
					if (left.Type is FuClassType klass && !(klass.GetElementType() is FuNumericType))
						ReportError(expr, "Method restricted to collections of numbers");
					break;
				case FuVisibility.FinalValueType:
					if (!left.Type!.AsClassType().GetValueType().IsFinal())
						ReportError(expr, "Method restricted to dictionaries with storage values");
					break;
				default:
					switch (expr.Symbol!.Id) {
					case FuId.ArrayLength:
						if (left.Type!.Id != FuId.MainArgsType && left.Type is FuArrayStorageType arrayStorage)
							return ToLiteralLong(expr, arrayStorage.Length);
						break;
					case FuId.StringLength:
						if (left is FuLiteralString leftLiteral) {
							int length = leftLiteral.GetAsciiLength();
							if (length >= 0)
								return ToLiteralLong(expr, length);
						}
						break;
					default:
						break;
					}
					break;
				}
				if (!(member is FuMethodGroup)) {
					if (left is FuSymbolReference leftType && leftType.Symbol is FuType) {
						if (!member.IsStatic())
							ReportError(expr, $"Cannot use instance member '{expr.Name}' without an object");
					}
					else if (member.IsStatic())
						ReportError(expr, $"'{expr.Name}' is static");
				}
			}
			if (result != expr)
				return result;
			return new FuSymbolReference { Loc = expr.Loc, Left = left, Name = expr.Name, Symbol = expr.Symbol, Type = expr.Type };
		}

		static FuRangeType Union(FuRangeType left, FuRangeType? right)
		{
			if (right == null)
				return left;
			if (right!.Min < left.Min) {
				if (right!.Max >= left.Max)
					return right!;
				return FuRangeType.New(right!.Min, left.Max);
			}
			if (right!.Max > left.Max)
				return FuRangeType.New(left.Min, right!.Max);
			return left;
		}

		FuType GetIntegerType(FuExpr left, FuExpr right)
		{
			FuType type = this.Host.Program.System.PromoteIntegerTypes(left.Type!, right.Type!);
			Coerce(left, type);
			Coerce(right, type);
			return type;
		}

		FuType GetShiftType(FuExpr left, FuExpr right)
		{
			FuIntegerType intType = this.Host.Program.System.IntType;
			Coerce(left, intType);
			Coerce(right, intType);
			return left.Type is FuRangeType ? intType : left.Type!;
		}

		FuType GetNumericType(FuExpr left, FuExpr right)
		{
			FuType type = this.Host.Program.System.PromoteNumericTypes(left.Type!, right.Type!);
			Coerce(left, type);
			Coerce(right, type);
			return type;
		}

		static int SaturatedNeg(int a)
		{
			if (a == -2147483648)
				return 2147483647;
			return -a;
		}

		static int SaturatedAdd(int a, int b)
		{
			long c = a;
			return (int) Math.Clamp(c + b, -2147483648, 2147483647);
		}

		static int SaturatedSub(int a, int b)
		{
			if (b == -2147483648)
				return a < 0 ? a ^ b : 2147483647;
			return SaturatedAdd(a, -b);
		}

		static int SaturatedMul(int a, int b)
		{
			if (a == 0 || b == 0)
				return 0;
			if (a == -2147483648)
				return b >> 31 ^ a;
			if (b == -2147483648)
				return a >> 31 ^ b;
			if (2147483647 / Math.Abs(a) < Math.Abs(b))
				return (a ^ b) >> 31 ^ 2147483647;
			return a * b;
		}

		static int SaturatedDiv(int a, int b)
		{
			if (a == -2147483648 && b == -1)
				return 2147483647;
			return a / b;
		}

		static int SaturatedShiftRight(int a, int b) => a >> (b >= 31 || b < 0 ? 31 : b);

		static FuRangeType BitwiseUnsignedOp(FuRangeType left, FuToken op, FuRangeType right)
		{
			int leftVariableBits = left.GetVariableBits();
			int rightVariableBits = right.GetVariableBits();
			int min;
			int max;
			switch (op) {
			case FuToken.And:
				min = left.Min & right.Min & ~FuRangeType.GetMask(~left.Min & ~right.Min & (leftVariableBits | rightVariableBits));
				max = (left.Max | leftVariableBits) & (right.Max | rightVariableBits);
				if (max > left.Max)
					max = left.Max;
				if (max > right.Max)
					max = right.Max;
				break;
			case FuToken.Or:
				min = (left.Min & ~leftVariableBits) | (right.Min & ~rightVariableBits);
				max = left.Max | right.Max | FuRangeType.GetMask(left.Max & right.Max & FuRangeType.GetMask(leftVariableBits | rightVariableBits));
				if (min < left.Min)
					min = left.Min;
				if (min < right.Min)
					min = right.Min;
				break;
			case FuToken.Xor:
				int variableBits = leftVariableBits | rightVariableBits;
				min = (left.Min ^ right.Min) & ~variableBits;
				max = (left.Max ^ right.Max) | variableBits;
				break;
			default:
				throw new NotImplementedException();
			}
			if (min > max)
				return FuRangeType.New(max, min);
			return FuRangeType.New(min, max);
		}

		bool IsEnumOp(FuExpr left, FuExpr right)
		{
			if (left.Type is FuEnum) {
				if (left.Type!.Id != FuId.BoolType && !(left.Type is FuEnumFlags))
					ReportError(left, $"Define flags enumeration as 'enum* {left.Type}'");
				Coerce(right, left.Type!);
				return true;
			}
			return false;
		}

		FuType BitwiseOp(FuExpr left, FuToken op, FuExpr right)
		{
			if (left.Type is FuRangeType leftRange && right.Type is FuRangeType rightRange) {
				FuRangeType? range = null;
				FuRangeType? rightNegative;
				FuRangeType? rightPositive;
				if (rightRange.Min >= 0) {
					rightNegative = null;
					rightPositive = rightRange;
				}
				else if (rightRange.Max < 0) {
					rightNegative = rightRange;
					rightPositive = null;
				}
				else {
					rightNegative = FuRangeType.New(rightRange.Min, -1);
					rightPositive = FuRangeType.New(0, rightRange.Max);
				}
				if (leftRange.Min < 0) {
					FuRangeType leftNegative = leftRange.Max < 0 ? leftRange : FuRangeType.New(leftRange.Min, -1);
					if (rightNegative != null)
						range = BitwiseUnsignedOp(leftNegative, op, rightNegative!);
					if (rightPositive != null)
						range = Union(BitwiseUnsignedOp(leftNegative, op, rightPositive!), range);
				}
				if (leftRange.Max >= 0) {
					FuRangeType leftPositive = leftRange.Min >= 0 ? leftRange : FuRangeType.New(0, leftRange.Max);
					if (rightNegative != null)
						range = Union(BitwiseUnsignedOp(leftPositive, op, rightNegative!), range);
					if (rightPositive != null)
						range = Union(BitwiseUnsignedOp(leftPositive, op, rightPositive!), range);
				}
				return range!;
			}
			if (IsEnumOp(left, right))
				return left.Type!;
			return GetIntegerType(left, right);
		}

		static FuRangeType NewRangeType(int a, int b, int c, int d)
		{
			if (a > b) {
				int t = a;
				a = b;
				b = t;
			}
			if (c > d) {
				int t = c;
				c = d;
				d = t;
			}
			return FuRangeType.New(a <= c ? a : c, b >= d ? b : d);
		}

		FuLiteral ToLiteralBool(FuExpr expr, bool value)
		{
			FuLiteral result = value ? new FuLiteralTrue() : new FuLiteralFalse();
			result.Loc = expr.Loc;
			result.Type = this.Host.Program.System.BoolType;
			return result;
		}

		FuLiteralLong ToLiteralLong(FuExpr expr, long value) => this.Host.Program.System.NewLiteralLong(value, expr.Loc);

		FuLiteralDouble ToLiteralDouble(FuExpr expr, double value) => new FuLiteralDouble { Loc = expr.Loc, Type = this.Host.Program.System.DoubleType, Value = value };

		void CheckLValue(FuExpr expr)
		{
			for (;;) {
				switch (expr) {
				case FuSymbolReference symbol:
					switch (symbol.Symbol) {
					case FuVar def:
						def.IsAssigned = true;
						switch (symbol.Symbol!.Parent) {
						case FuFor forLoop:
							forLoop.IsRange = false;
							break;
						case FuForeach:
							ReportError(expr, "Cannot assign a foreach iteration variable");
							break;
						default:
							break;
						}
						for (FuScope scope = this.CurrentScope!; !(scope is FuClass); scope = scope.Parent!) {
							if (scope is FuFor forLoop && forLoop.IsRange && forLoop.Cond is FuBinaryExpr binaryCond && binaryCond.Right!.IsReferenceTo(symbol.Symbol!))
								forLoop.IsRange = false;
						}
						return;
					case FuField:
						if (symbol.Left == null) {
							if (!this.CurrentMethod!.IsMutator())
								ReportError(expr, "Cannot modify field in a non-mutating method");
							return;
						}
						switch (symbol.Left!.Type) {
						case FuStorageType:
							expr = symbol.Left!;
							break;
						case FuReadWriteClassType:
							return;
						case FuClassType:
							ReportError(expr, "Cannot modify field through a read-only reference");
							return;
						default:
							throw new NotImplementedException();
						}
						break;
					case FuStaticProperty:
						return;
					default:
						ReportError(expr, "Cannot modify this");
						return;
					}
					break;
				case FuBinaryExpr indexing when indexing.Op == FuToken.LeftBracket:
					switch (indexing.Left.Type) {
					case FuStorageType:
						expr = indexing.Left;
						break;
					case FuReadWriteClassType:
						return;
					case FuClassType:
						ReportError(expr, "Cannot modify collection through a read-only reference");
						return;
					default:
						throw new NotImplementedException();
					}
					break;
				case FuCallExpr call:
					switch (call.Type) {
					case FuReadWriteClassType:
						return;
					case FuClassType:
						ReportError(expr, "Cannot modify this");
						return;
					default:
						throw new NotImplementedException();
					}
				default:
					ReportError(expr, "Cannot modify this");
					return;
				}
			}
		}

		FuInterpolatedString Concatenate(FuInterpolatedString left, FuInterpolatedString right)
		{
			FuInterpolatedString result = new FuInterpolatedString { Loc = left.Loc, Type = this.Host.Program.System.StringStorageType };
			result.Parts.AddRange(left.Parts);
			if (right.Parts.Count == 0)
				result.Suffix = left.Suffix + right.Suffix;
			else {
				result.Parts.AddRange(right.Parts);
				FuInterpolatedPart middle = result.Parts[left.Parts.Count];
				middle.Prefix = left.Suffix + middle.Prefix;
				result.Suffix = right.Suffix;
			}
			return result;
		}

		FuInterpolatedString ToInterpolatedString(FuExpr expr)
		{
			if (expr is FuInterpolatedString interpolated)
				return interpolated;
			FuInterpolatedString result = new FuInterpolatedString { Loc = expr.Loc, Type = this.Host.Program.System.StringStorageType };
			if (expr is FuLiteralString literal)
				result.Suffix = literal.Value;
			else {
				result.AddPart("", expr);
				result.Suffix = "";
			}
			return result;
		}

		void CheckComparison(FuExpr left, FuExpr right)
		{
			if (left.Type is FuEnum)
				Coerce(right, left.Type!);
			else {
				FuType doubleType = this.Host.Program.System.DoubleType;
				Coerce(left, doubleType);
				Coerce(right, doubleType);
			}
		}

		void OpenScope(FuScope scope)
		{
			scope.Parent = this.CurrentScope;
			this.CurrentScope = scope;
		}

		void CloseScope()
		{
			this.CurrentScope = this.CurrentScope!.Parent;
		}

		void CheckInstantiable(FuClass klass, FuExpr location)
		{
			switch (klass.CallType) {
			case FuCallType.Static:
				ReportError(location, "Cannot instantiate static class");
				break;
			case FuCallType.Abstract:
				ReportError(location, "Cannot instantiate abstract class");
				break;
			default:
				break;
			}
		}

		FuExpr ResolveNew(FuPrefixExpr expr)
		{
			if (expr.Type != null)
				return expr;
			FuType type;
			if (expr.Inner is FuBinaryExpr binaryNew && binaryNew.Op == FuToken.LeftBrace) {
				type = ToType(binaryNew.Left, true);
				if (!(type is FuClassType klass) || klass is FuReadWriteClassType)
					return PoisonError(expr, "Invalid argument to new");
				CheckInstantiable(klass.Class, expr);
				FuAggregateInitializer init = (FuAggregateInitializer) binaryNew.Right!;
				ResolveObjectLiteral(klass, init);
				expr.Type = new FuDynamicPtrType { Loc = expr.Loc, Class = klass.Class };
				expr.Inner = init;
				return expr;
			}
			type = ToType(expr.Inner!, true);
			switch (type) {
			case FuArrayStorageType array:
				expr.Type = new FuDynamicPtrType { Loc = expr.Loc, Class = this.Host.Program.System.ArrayPtrClass, TypeArg0 = array.GetElementType() };
				expr.Inner = array.LengthExpr;
				return expr;
			case FuStorageType klass:
				expr.Type = new FuDynamicPtrType { Loc = expr.Loc, Class = klass.Class, TypeArg0 = klass.TypeArg0, TypeArg1 = klass.TypeArg1 };
				expr.Inner = null;
				return expr;
			default:
				return PoisonError(expr, "Invalid argument to new");
			}
		}

		FuExpr VisitPrefixExpr(FuPrefixExpr expr)
		{
			FuExpr inner;
			FuType type;
			switch (expr.Op) {
			case FuToken.Increment:
			case FuToken.Decrement:
				inner = VisitExpr(expr.Inner!);
				if (inner == this.Poison)
					return inner;
				CheckLValue(inner);
				Coerce(inner, this.Host.Program.System.DoubleType);
				if (inner.Type is FuRangeType xcrementRange) {
					int delta = expr.Op == FuToken.Increment ? 1 : -1;
					type = FuRangeType.New(xcrementRange.Min + delta, xcrementRange.Max + delta);
				}
				else
					type = inner.Type!;
				expr.Inner = inner;
				expr.Type = type;
				return expr;
			case FuToken.Minus:
				inner = VisitExpr(expr.Inner!);
				if (inner == this.Poison)
					return inner;
				Coerce(inner, this.Host.Program.System.DoubleType);
				if (inner.Type is FuRangeType negRange) {
					if (negRange.Min == negRange.Max)
						return ToLiteralLong(expr, -negRange.Min);
					type = FuRangeType.New(SaturatedNeg(negRange.Max), SaturatedNeg(negRange.Min));
				}
				else if (inner is FuLiteralDouble d)
					return ToLiteralDouble(expr, -d.Value);
				else if (inner is FuLiteralLong l)
					return ToLiteralLong(expr, -l.Value);
				else
					type = inner.Type!;
				break;
			case FuToken.Tilde:
				inner = VisitExpr(expr.Inner!);
				if (inner == this.Poison)
					return inner;
				if (inner.Type is FuEnumFlags)
					type = inner.Type!;
				else {
					Coerce(inner, this.Host.Program.System.IntType);
					if (inner.Type is FuRangeType notRange)
						type = FuRangeType.New(~notRange.Max, ~notRange.Min);
					else
						type = inner.Type!;
				}
				break;
			case FuToken.ExclamationMark:
				inner = ResolveBool(expr.Inner!);
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.New:
				return ResolveNew(expr);
			case FuToken.Resource:
				if (!(FoldConst(expr.Inner!) is FuLiteralString resourceName))
					return PoisonError(expr.Inner!, "Resource name must be a string");
				inner = resourceName;
				type = new FuArrayStorageType { Class = this.Host.Program.System.ArrayStorageClass, TypeArg0 = this.Host.Program.System.ByteType, Length = this.Host.GetResourceLength(resourceName.Value, expr) };
				break;
			default:
				throw new NotImplementedException();
			}
			return new FuPrefixExpr { Loc = expr.Loc, Op = expr.Op, Inner = inner, Type = type };
		}

		FuExpr VisitPostfixExpr(FuPostfixExpr expr)
		{
			expr.Inner = VisitExpr(expr.Inner!);
			switch (expr.Op) {
			case FuToken.Increment:
			case FuToken.Decrement:
				CheckLValue(expr.Inner!);
				Coerce(expr.Inner!, this.Host.Program.System.DoubleType);
				expr.Type = expr.Inner!.Type;
				return expr;
			default:
				return PoisonError(expr, $"Unexpected {FuLexer.TokenToString(expr.Op)}");
			}
		}

		static bool CanCompareEqual(FuType left, FuType right)
		{
			switch (left) {
			case FuNumericType:
				return right is FuNumericType;
			case FuEnum:
				return left == right;
			case FuClassType leftClass:
				if (left.Nullable && right.Id == FuId.NullType)
					return true;
				if ((left is FuStorageType && right is FuOwningType) || (left is FuDynamicPtrType && right is FuStorageType))
					return false;
				return right is FuClassType rightClass && (leftClass.Class.IsSameOrBaseOf(rightClass.Class) || rightClass.Class.IsSameOrBaseOf(leftClass.Class)) && leftClass.EqualTypeArguments(rightClass);
			default:
				return left.Id == FuId.NullType && right.Nullable;
			}
		}

		FuExpr ResolveEquality(FuBinaryExpr expr, FuExpr left, FuExpr right)
		{
			if (!CanCompareEqual(left.Type!, right.Type!))
				return PoisonError(expr, $"Cannot compare '{left.Type}' with '{right.Type}'");
			if (left.Type is FuRangeType leftRange && right.Type is FuRangeType rightRange) {
				if (leftRange.Min == leftRange.Max && leftRange.Min == rightRange.Min && leftRange.Min == rightRange.Max)
					return ToLiteralBool(expr, expr.Op == FuToken.Equal);
				if (leftRange.Max < rightRange.Min || leftRange.Min > rightRange.Max)
					return ToLiteralBool(expr, expr.Op == FuToken.NotEqual);
			}
			else {
				switch (left) {
				case FuLiteralLong leftLong when right is FuLiteralLong rightLong:
					return ToLiteralBool(expr, (expr.Op == FuToken.NotEqual) ^ (leftLong.Value == rightLong.Value));
				case FuLiteralDouble leftDouble when right is FuLiteralDouble rightDouble:
					return ToLiteralBool(expr, (expr.Op == FuToken.NotEqual) ^ (leftDouble.Value == rightDouble.Value));
				case FuLiteralString leftString when right is FuLiteralString rightString:
					return ToLiteralBool(expr, (expr.Op == FuToken.NotEqual) ^ (leftString.Value == rightString.Value));
				case FuLiteralNull when right is FuLiteralNull:
				case FuLiteralFalse when right is FuLiteralFalse:
				case FuLiteralTrue when right is FuLiteralTrue:
					return ToLiteralBool(expr, expr.Op == FuToken.Equal);
				case FuLiteralFalse when right is FuLiteralTrue:
				case FuLiteralTrue when right is FuLiteralFalse:
					return ToLiteralBool(expr, expr.Op == FuToken.NotEqual);
				default:
					break;
				}
				if (left.Type is FuEnum && left.IsConst(false) && right.IsConst(false))
					return ToLiteralBool(expr, (expr.Op == FuToken.NotEqual) ^ (left.IntValue() == right.IntValue()));
			}
			TakePtr(left);
			TakePtr(right);
			return new FuBinaryExpr { Loc = expr.Loc, Left = left, Op = expr.Op, Right = right, Type = this.Host.Program.System.BoolType };
		}

		void SetSharedAssign(FuExpr left, FuExpr right)
		{
			if (left.Type is FuDynamicPtrType && !right.IsUnique()) {
				left.SetShared();
				right.SetShared();
			}
		}

		void CheckIsHierarchy(FuClassType leftPtr, FuExpr left, FuClass rightClass, FuExpr expr, string op, string alwaysMessage, string neverMessage)
		{
			if (rightClass.IsSameOrBaseOf(leftPtr.Class))
				ReportError(expr, $"'{left}' is '{leftPtr.Class.Name}', '{op} {rightClass.Name}' would {alwaysMessage}");
			else if (!leftPtr.Class.IsSameOrBaseOf(rightClass))
				ReportError(expr, $"'{leftPtr.Class.Name}' is not base class of '{rightClass.Name}', '{op} {rightClass.Name}' would {neverMessage}");
		}

		void CheckIsVar(FuExpr left, FuVar def, FuExpr expr, string op, string alwaysMessage, string neverMessage)
		{
			if (!(def.Type is FuClassType rightPtr) || rightPtr is FuStorageType)
				ReportError(def.TypeExpr!, $"'{op}' with non-reference type");
			else {
				FuClassType leftPtr = (FuClassType) left.Type!;
				if (rightPtr is FuReadWriteClassType && !(leftPtr is FuDynamicPtrType) && (rightPtr is FuDynamicPtrType || !(leftPtr is FuReadWriteClassType)))
					ReportError(def.TypeExpr!, $"'{leftPtr}' cannot be casted to '{rightPtr}'");
				else {
					CheckIsHierarchy(leftPtr, left, rightPtr.Class, expr, op, alwaysMessage, neverMessage);
					if (rightPtr is FuDynamicPtrType dynamic) {
						left.SetShared();
						dynamic.Unique = false;
					}
				}
			}
		}

		FuExpr ResolveIs(FuBinaryExpr expr, FuExpr left, FuExpr right)
		{
			if (!(left.Type is FuClassType leftPtr) || left.Type is FuStorageType)
				return PoisonError(expr, "Left hand side of the 'is' operator must be an object reference");
			switch (right) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass klass:
				CheckIsHierarchy(leftPtr, left, klass, expr, "is", "always equal 'true'", "always equal 'false'");
				break;
			case FuVar def:
				CheckIsVar(left, def, expr, "is", "always equal 'true'", "always equal 'false'");
				break;
			default:
				return PoisonError(expr, "Right hand side of the 'is' operator must be a class name");
			}
			expr.Left = left;
			expr.Type = this.Host.Program.System.BoolType;
			return expr;
		}

		FuExpr VisitBinaryExpr(FuBinaryExpr expr)
		{
			FuExpr left = VisitExpr(expr.Left);
			FuExpr right = VisitExpr(expr.Right!, expr.Op == FuToken.Is);
			if (left == this.Poison || left.Type == this.Poison || right == this.Poison || right.Type == this.Poison)
				return this.Poison;
			FuType type;
			switch (expr.Op) {
			case FuToken.LeftBracket:
				if (!(left.Type is FuClassType klass))
					return PoisonError(expr, "Cannot index this object");
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Coerce(right, this.Host.Program.System.IntType);
					if (right.Type is FuRangeType stringIndexRange && stringIndexRange.Max < 0)
						ReportError(right, "Negative index");
					else if (left is FuLiteralString stringLiteral && right is FuLiteralLong indexLiteral) {
						long i = indexLiteral.Value;
						if (i >= 0 && i <= 2147483647) {
							int c = stringLiteral.GetAsciiAt((int) i);
							if (c >= 0)
								return FuLiteralChar.New(c, expr.Loc);
						}
					}
					type = this.Host.Program.System.CharType;
					break;
				case FuId.ArrayPtrClass:
				case FuId.ArrayStorageClass:
				case FuId.ListClass:
					Coerce(right, this.Host.Program.System.IntType);
					if (right.Type is FuRangeType indexRange) {
						if (indexRange.Max < 0)
							ReportError(right, "Negative index");
						else if (klass.Id != FuId.MainArgsType && klass is FuArrayStorageType array && indexRange.Min >= array.Length)
							ReportError(right, "Array index out of bounds");
					}
					type = klass.GetElementType();
					break;
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.OrderedDictionaryClass:
					Coerce(right, klass.GetKeyType());
					type = klass.GetValueType();
					break;
				default:
					return PoisonError(expr, "Cannot index this object");
				}
				break;
			case FuToken.Plus:
				if (left.Type is FuRangeType leftAdd && right.Type is FuRangeType rightAdd) {
					type = FuRangeType.New(SaturatedAdd(leftAdd.Min, rightAdd.Min), SaturatedAdd(leftAdd.Max, rightAdd.Max));
				}
				else if (left.Type is FuStringType) {
					Coerce(right, this.Host.Program.System.StringPtrType);
					if (left is FuLiteralString leftLiteral && right is FuLiteralString rightLiteral)
						return this.Host.Program.System.NewLiteralString(leftLiteral.Value + rightLiteral.Value, expr.Loc);
					if (left is FuInterpolatedString || right is FuInterpolatedString)
						return Concatenate(ToInterpolatedString(left), ToInterpolatedString(right));
					type = this.Host.Program.System.StringStorageType;
				}
				else
					type = GetNumericType(left, right);
				break;
			case FuToken.Minus:
				if (left.Type is FuRangeType leftSub && right.Type is FuRangeType rightSub) {
					type = FuRangeType.New(SaturatedSub(leftSub.Min, rightSub.Max), SaturatedSub(leftSub.Max, rightSub.Min));
				}
				else
					type = GetNumericType(left, right);
				break;
			case FuToken.Asterisk:
				if (left.Type is FuRangeType leftMul && right.Type is FuRangeType rightMul) {
					type = NewRangeType(SaturatedMul(leftMul.Min, rightMul.Min), SaturatedMul(leftMul.Min, rightMul.Max), SaturatedMul(leftMul.Max, rightMul.Min), SaturatedMul(leftMul.Max, rightMul.Max));
				}
				else
					type = GetNumericType(left, right);
				break;
			case FuToken.Slash:
				if (left.Type is FuRangeType leftDiv && right.Type is FuRangeType rightDiv) {
					int denMin = rightDiv.Min;
					if (denMin == 0)
						denMin = 1;
					int denMax = rightDiv.Max;
					if (denMax == 0)
						denMax = -1;
					type = NewRangeType(SaturatedDiv(leftDiv.Min, denMin), SaturatedDiv(leftDiv.Min, denMax), SaturatedDiv(leftDiv.Max, denMin), SaturatedDiv(leftDiv.Max, denMax));
				}
				else
					type = GetNumericType(left, right);
				break;
			case FuToken.Mod:
				if (left.Type is FuRangeType leftMod && right.Type is FuRangeType rightMod) {
					int den = ~Math.Min(rightMod.Min, -rightMod.Max);
					if (den < 0)
						return PoisonError(expr, "Mod zero");
					type = FuRangeType.New(leftMod.Min >= 0 ? 0 : Math.Max(leftMod.Min, -den), leftMod.Max < 0 ? 0 : Math.Min(leftMod.Max, den));
				}
				else
					type = GetIntegerType(left, right);
				break;
			case FuToken.And:
			case FuToken.Or:
			case FuToken.Xor:
				type = BitwiseOp(left, expr.Op, right);
				break;
			case FuToken.ShiftLeft:
				if (left.Type is FuRangeType leftShl && right.Type is FuRangeType rightShl && leftShl.Min == leftShl.Max && rightShl.Min == rightShl.Max) {
					int result = leftShl.Min << rightShl.Min;
					type = FuRangeType.New(result, result);
				}
				else
					type = GetShiftType(left, right);
				break;
			case FuToken.ShiftRight:
				if (left.Type is FuRangeType leftShr && right.Type is FuRangeType rightShr) {
					int shiftMin = rightShr.Min;
					int shiftMax = rightShr.Max;
					if (rightShr.Min < 0) {
						shiftMin = 0;
						shiftMax = 32;
					}
					type = FuRangeType.New(SaturatedShiftRight(leftShr.Min, leftShr.Min < 0 ? shiftMin : shiftMax), SaturatedShiftRight(leftShr.Max, leftShr.Max < 0 ? shiftMax : shiftMin));
				}
				else
					type = GetShiftType(left, right);
				break;
			case FuToken.Equal:
			case FuToken.NotEqual:
				return ResolveEquality(expr, left, right);
			case FuToken.Less:
				if (left.Type is FuRangeType leftLess && right.Type is FuRangeType rightLess) {
					if (leftLess.Max < rightLess.Min)
						return ToLiteralBool(expr, true);
					if (leftLess.Min >= rightLess.Max)
						return ToLiteralBool(expr, false);
				}
				else
					CheckComparison(left, right);
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.LessOrEqual:
				if (left.Type is FuRangeType leftLeq && right.Type is FuRangeType rightLeq) {
					if (leftLeq.Max <= rightLeq.Min)
						return ToLiteralBool(expr, true);
					if (leftLeq.Min > rightLeq.Max)
						return ToLiteralBool(expr, false);
				}
				else
					CheckComparison(left, right);
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.Greater:
				if (left.Type is FuRangeType leftGreater && right.Type is FuRangeType rightGreater) {
					if (leftGreater.Min > rightGreater.Max)
						return ToLiteralBool(expr, true);
					if (leftGreater.Max <= rightGreater.Min)
						return ToLiteralBool(expr, false);
				}
				else
					CheckComparison(left, right);
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.GreaterOrEqual:
				if (left.Type is FuRangeType leftGeq && right.Type is FuRangeType rightGeq) {
					if (leftGeq.Min >= rightGeq.Max)
						return ToLiteralBool(expr, true);
					if (leftGeq.Max < rightGeq.Min)
						return ToLiteralBool(expr, false);
				}
				else
					CheckComparison(left, right);
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.CondAnd:
				Coerce(left, this.Host.Program.System.BoolType);
				Coerce(right, this.Host.Program.System.BoolType);
				if (left is FuLiteralTrue)
					return right;
				if (left is FuLiteralFalse || right is FuLiteralTrue)
					return left;
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.CondOr:
				Coerce(left, this.Host.Program.System.BoolType);
				Coerce(right, this.Host.Program.System.BoolType);
				if (left is FuLiteralTrue || right is FuLiteralFalse)
					return left;
				if (left is FuLiteralFalse)
					return right;
				type = this.Host.Program.System.BoolType;
				break;
			case FuToken.Assign:
				CheckLValue(left);
				CoercePermanent(right, left.Type!);
				if (left.Type is FuStorageType && right is FuSymbolReference && !(left is FuSymbolReference symbol && symbol.Symbol is FuNamedValue storageDef && storageDef.IsAssignableStorage()))
					ReportError(right, "Cannot copy object storage");
				SetSharedAssign(left, right);
				expr.Left = left;
				expr.Right = right;
				expr.Type = left.Type;
				return expr;
			case FuToken.AddAssign:
				CheckLValue(left);
				if (left.Type!.Id == FuId.StringStorageType)
					Coerce(right, this.Host.Program.System.StringPtrType);
				else if (left.Type!.Id == FuId.StringPtrType)
					ReportError(left, $"'{left}' is 'string', concatenation requires 'string()'");
				else {
					Coerce(left, this.Host.Program.System.DoubleType);
					Coerce(right, left.Type!);
				}
				expr.Left = left;
				expr.Right = right;
				expr.Type = left.Type;
				return expr;
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
				CheckLValue(left);
				Coerce(left, this.Host.Program.System.DoubleType);
				Coerce(right, left.Type!);
				expr.Left = left;
				expr.Right = right;
				expr.Type = left.Type;
				return expr;
			case FuToken.ModAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				CheckLValue(left);
				Coerce(left, this.Host.Program.System.IntType);
				Coerce(right, this.Host.Program.System.IntType);
				expr.Left = left;
				expr.Right = right;
				expr.Type = left.Type;
				return expr;
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
				CheckLValue(left);
				if (!IsEnumOp(left, right)) {
					Coerce(left, this.Host.Program.System.IntType);
					Coerce(right, this.Host.Program.System.IntType);
				}
				expr.Left = left;
				expr.Right = right;
				expr.Type = left.Type;
				return expr;
			case FuToken.Is:
				return ResolveIs(expr, left, right);
			default:
				throw new NotImplementedException();
			}
			if (type is FuRangeType range && range.Min == range.Max)
				return ToLiteralLong(expr, range.Min);
			return new FuBinaryExpr { Loc = expr.Loc, Left = left, Op = expr.Op, Right = right, Type = type };
		}

		FuType TryGetPtr(FuType type, bool nullable)
		{
			if (type.Id == FuId.StringStorageType)
				return nullable ? this.Host.Program.System.StringNullablePtrType : this.Host.Program.System.StringPtrType;
			if (type is FuStorageType storage)
				return new FuReadWriteClassType { Class = storage.Class.Id == FuId.ArrayStorageClass ? this.Host.Program.System.ArrayPtrClass : storage.Class, Nullable = nullable, TypeArg0 = storage.TypeArg0, TypeArg1 = storage.TypeArg1 };
			if (nullable && type is FuClassType ptr && !ptr.Nullable) {
				FuClassType result;
				if (type is FuDynamicPtrType)
					result = new FuDynamicPtrType();
				else if (type is FuReadWriteClassType)
					result = new FuReadWriteClassType();
				else
					result = new FuClassType();
				result.Class = ptr.Class;
				result.Nullable = true;
				result.TypeArg0 = ptr.TypeArg0;
				result.TypeArg1 = ptr.TypeArg1;
				return result;
			}
			return type;
		}

		FuType GetCommonType(FuExpr left, FuExpr right)
		{
			if (left.Type is FuRangeType leftRange && right.Type is FuRangeType rightRange)
				return Union(leftRange, rightRange);
			bool nullable = left.Type!.Nullable || right.Type!.Nullable;
			FuType ptr = TryGetPtr(left.Type!, nullable);
			if (ptr.IsAssignableFrom(right.Type!))
				return ptr;
			ptr = TryGetPtr(right.Type!, nullable);
			if (ptr.IsAssignableFrom(left.Type!))
				return ptr;
			if (left.Type is FuClassType leftClass && right.Type is FuClassType rightClass && leftClass.EqualTypeArguments(rightClass)) {
				FuClass? klass = leftClass.Class.GetLowestCommonAncestor(rightClass.Class);
				if (klass != null) {
					FuClassType result;
					if (!(leftClass is FuReadWriteClassType) || !(rightClass is FuReadWriteClassType))
						result = new FuClassType();
					else if (leftClass is FuDynamicPtrType && rightClass is FuDynamicPtrType)
						result = new FuDynamicPtrType();
					else
						result = new FuReadWriteClassType();
					result.Class = klass!;
					result.Nullable = nullable;
					result.TypeArg0 = leftClass.TypeArg0;
					result.TypeArg1 = leftClass.TypeArg1;
					return result;
				}
			}
			return PoisonError(left, $"Incompatible types: '{left.Type}' and '{right.Type}'");
		}

		FuExpr VisitSelectExpr(FuSelectExpr expr)
		{
			FuExpr cond = ResolveBool(expr.Cond);
			FuExpr onTrue = VisitExpr(expr.OnTrue);
			FuExpr onFalse = VisitExpr(expr.OnFalse);
			if (onTrue == this.Poison || onTrue.Type == this.Poison || onFalse == this.Poison || onFalse.Type == this.Poison)
				return this.Poison;
			FuType type = GetCommonType(onTrue, onFalse);
			Coerce(onTrue, type);
			Coerce(onFalse, type);
			if (cond is FuLiteralTrue)
				return onTrue;
			if (cond is FuLiteralFalse)
				return onFalse;
			return new FuSelectExpr { Loc = expr.Loc, Cond = cond, OnTrue = onTrue, OnFalse = onFalse, Type = type };
		}

		FuType EvalType(FuClassType generic, FuType type)
		{
			switch (type.Id) {
			case FuId.TypeParam0:
				return generic.TypeArg0!;
			case FuId.TypeParam0NotFinal:
				return generic.TypeArg0!.IsFinal() ? null! : generic.TypeArg0!;
			case FuId.TypeParam1:
				return generic.TypeArg1!;
			default:
				break;
			}
			if (type is FuClassType collection && collection.Class.TypeParameterCount == 1 && collection.TypeArg0!.Id == FuId.TypeParam0) {
				FuClassType result = type is FuReadWriteClassType ? new FuReadWriteClassType() : new FuClassType();
				result.Class = collection.Class;
				result.TypeArg0 = generic.TypeArg0;
				return result;
			}
			return type;
		}

		bool CanCall(FuExpr? obj, FuMethod method, List<FuExpr> arguments)
		{
			FuVar? param = method.FirstParameter();
			foreach (FuExpr arg in arguments) {
				if (param == null)
					return false;
				FuType type = param!.Type!;
				if (obj != null && obj!.Type is FuClassType generic)
					type = EvalType(generic, type);
				if (!type.IsAssignableFrom(arg.Type!))
					return false;
				param = param!.NextVar();
			}
			return param == null || param!.Value != null;
		}

		static bool MethodHasThrows(FuMethodBase method, FuClass exception) => method.Throws.Exists(symbol => symbol.Symbol is FuClass klass && klass.IsSameOrBaseOf(exception));

		FuExpr ResolveCallWithArguments(FuCallExpr expr, List<FuExpr> arguments)
		{
			if (!(VisitExpr(expr.Method) is FuSymbolReference symbol))
				return this.Poison;
			FuMethod method;
			switch (symbol.Symbol) {
			case null:
				return this.Poison;
			case FuMethod m:
				method = m;
				break;
			case FuMethodGroup group:
				method = group.Methods[0]!;
				if (!CanCall(symbol.Left, method, arguments))
					method = group.Methods[1]!;
				break;
			default:
				return PoisonError(symbol, "Expected a method");
			}
			if (!method.IsStatic() && method.IsMutator()) {
				if (symbol.Left == null) {
					if (!this.CurrentMethod!.IsMutator())
						ReportError(expr.Method, $"Cannot call mutating method '{method.Name}' from a non-mutating method");
				}
				else if (symbol.Left is FuSymbolReference baseRef && baseRef.Symbol!.Id == FuId.BasePtr) {
				}
				else if (symbol.Left!.Type is FuStorageType)
					CheckLValue(symbol.Left!);
				else if (!(symbol.Left!.Type is FuReadWriteClassType)) {
					switch (method.Id) {
					case FuId.IntTryParse:
					case FuId.NIntTryParse:
					case FuId.LongTryParse:
					case FuId.FloatTryParse:
					case FuId.DoubleTryParse:
						if (symbol.Left is FuSymbolReference varRef && varRef.Symbol is FuVar def)
							def.IsAssigned = true;
						break;
					default:
						ReportError(symbol.Left!, $"Cannot call mutating method '{method.Name}' on a read-only reference");
						break;
					}
				}
			}
			int i = 0;
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				FuType? type = param!.Type;
				if (symbol.Left != null && symbol.Left!.Type is FuClassType generic) {
					type = EvalType(generic, type!);
					if (type == null)
						continue;
				}
				if (i >= arguments.Count) {
					if (param!.Value != null)
						break;
					return PoisonError(expr, $"Too few arguments for '{method.Name}'");
				}
				FuExpr arg = arguments[i++];
				if (type!.Id == FuId.TypeParam0Predicate && arg is FuLambdaExpr lambda) {
					lambda.First!.Type = symbol.Left!.Type!.AsClassType().TypeArg0;
					OpenScope(lambda);
					lambda.Body = VisitExpr(lambda.Body);
					CloseScope();
					Coerce(lambda.Body, this.Host.Program.System.BoolType);
					Coerce(lambda.Body, this.Host.Program.System.BoolType);
				}
				else {
					Coerce(arg, type!);
					if (type is FuDynamicPtrType)
						arg.SetShared();
				}
			}
			if (i < arguments.Count)
				return PoisonError(arguments[i], $"Too many arguments for '{method.Name}'");
			foreach (FuSymbolReference exceptionDecl in method.Throws) {
				if (this.CurrentMethod == null) {
					ReportError(expr.Method, $"Cannot call method '{method.Name}' here because it is marked 'throws'");
					break;
				}
				if (exceptionDecl.Symbol is FuClass exception && !MethodHasThrows(this.CurrentMethod!, exception))
					ReportError(expr.Method, $"Method marked 'throws {exception.Name}' called from a method without it");
			}
			symbol.Symbol = method;
			if (method.IsStatic() && method.Body is FuReturn ret && arguments.TrueForAll(arg => arg is FuLiteral) && !this.CurrentPureMethods.Contains(method)) {
				this.CurrentPureMethods.Add(method);
				i = 0;
				for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
					if (i < arguments.Count)
						this.CurrentPureArguments[param] = arguments[i++];
					else
						this.CurrentPureArguments[param] = param!.Value!;
				}
				FuScope callSite = this.CurrentScope!;
				ret.Parent = method.Parameters;
				this.CurrentScope = ret;
				FuExpr result = VisitExpr(ret.Value!);
				this.CurrentScope = callSite;
				for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar())
					this.CurrentPureArguments.Remove(param!);
				this.CurrentPureMethods.Remove(method);
				if (result is FuLiteral)
					return result;
			}
			if (this.CurrentMethod != null)
				this.CurrentMethod!.Calls.Add(method);
			if (this.CurrentPureArguments.Count == 0) {
				expr.Method = symbol;
				FuType type = method.Type!;
				if (symbol.Left != null && symbol.Left!.Type is FuClassType generic)
					type = EvalType(generic, type);
				else if (arguments.Exists(arg => arg.Type == null)) {
				}
				else if (type.Id == FuId.FloatingType)
					type = arguments.Exists(arg => arg.Type!.Id == FuId.DoubleType) ? this.Host.Program.System.DoubleType : this.Host.Program.System.FloatType;
				else if (type.Id == FuId.NumericType) {
					type = arguments.Exists(arg => arg.Type!.Id == FuId.DoubleType) ? this.Host.Program.System.DoubleType : arguments.Exists(arg => arg.Type!.Id == FuId.FloatType) ? this.Host.Program.System.FloatType : arguments.Exists(arg => arg.Type!.Id == FuId.LongType) ? this.Host.Program.System.LongType : arguments.Exists(arg => arg.Type!.Id == FuId.NIntType) ? this.Host.Program.System.NIntType : this.Host.Program.System.IntType;
				}
				expr.Type = type;
			}
			if (method.Id == FuId.EnumToInt && symbol.Left!.IsConst(false))
				return ToLiteralLong(expr, symbol.Left!.IntValue());
			return expr;
		}

		FuExpr VisitCallExpr(FuCallExpr expr)
		{
			if (this.CurrentPureArguments.Count == 0) {
				List<FuExpr> arguments = expr.Arguments;
				for (int i = 0; i < arguments.Count; i++) {
					if (!(arguments[i] is FuLambdaExpr))
						arguments[i] = VisitExpr(arguments[i]);
				}
				return ResolveCallWithArguments(expr, arguments);
			}
			else {
				List<FuExpr> arguments = new List<FuExpr>();
				foreach (FuExpr arg in expr.Arguments)
					arguments.Add(VisitExpr(arg));
				return ResolveCallWithArguments(expr, arguments);
			}
		}

		void ResolveObjectLiteral(FuClassType klass, FuAggregateInitializer init)
		{
			foreach (FuExpr item in init.Items) {
				FuBinaryExpr field = (FuBinaryExpr) item;
				Debug.Assert(field.Op == FuToken.Assign);
				FuSymbolReference symbol = (FuSymbolReference) field.Left;
				Lookup(symbol, klass.Class);
				if (symbol.Symbol is FuField member) {
					field.Right = VisitExpr(field.Right!);
					Coerce(field.Right!, symbol.Type!);
					SetSharedAssign(field.Left, field.Right!);
					AddCppFriend(member);
				}
				else
					ReportError(field.Left, "Expected a field");
			}
		}

		static void InitUnique(FuNamedValue varOrField)
		{
			if (varOrField.Type is FuDynamicPtrType dynamic) {
				if (varOrField.Value == null || varOrField.Value!.IsUnique())
					dynamic.Unique = true;
				else
					varOrField.Value!.SetShared();
			}
		}

		void VisitVar(FuVar expr)
		{
			FuType type = ResolveType(expr);
			if (expr.Value != null) {
				if (type is FuStorageType storage && expr.Value is FuAggregateInitializer init)
					ResolveObjectLiteral(storage, init);
				else {
					expr.Value = VisitExpr(expr.Value!);
					if (type is FuStorageType) {
						if (type is FuArrayStorageType array) {
							type = array.GetElementType();
							if (!(expr.Value is FuLiteral literal) || !literal.IsDefaultValue())
								ReportError(expr.Value!, "Only null, zero and false supported as an array initializer");
						}
						else if (expr.Value is FuLiteralNull) {
							this.CurrentScope!.Add(expr);
							return;
						}
						else if (expr.Value is FuSymbolReference)
							ReportError(expr.Value!, "Cannot copy object storage");
					}
					CoercePermanent(expr.Value!, type);
				}
			}
			InitUnique(expr);
			this.CurrentScope!.Add(expr);
		}

		FuExpr VisitExpr(FuExpr expr, bool allowScope = false)
		{
			switch (expr) {
			case FuAggregateInitializer aggregate:
				List<FuExpr> items = aggregate.Items;
				for (int i = 0; i < items.Count; i++)
					items[i] = VisitExpr(items[i]);
				return expr;
			case FuLiteral:
				return expr;
			case FuInterpolatedString interpolated:
				return VisitInterpolatedString(interpolated);
			case FuSymbolReference symbol:
				expr = VisitSymbolReference(symbol);
				if (!allowScope && expr == symbol && !(symbol.Symbol is FuNamedValue)) {
					ReportError(symbol, $"'{symbol}' is not an expression");
					return this.Poison;
				}
				return expr;
			case FuPrefixExpr prefix:
				return VisitPrefixExpr(prefix);
			case FuPostfixExpr postfix:
				return VisitPostfixExpr(postfix);
			case FuBinaryExpr binary:
				return VisitBinaryExpr(binary);
			case FuSelectExpr select:
				return VisitSelectExpr(select);
			case FuCallExpr call:
				return VisitCallExpr(call);
			case FuVar def:
				VisitVar(def);
				return expr;
			default:
				if (expr == this.Poison)
					return expr;
				throw new NotImplementedException();
			}
		}

		FuExpr ResolveBool(FuExpr expr)
		{
			expr = VisitExpr(expr);
			Coerce(expr, this.Host.Program.System.BoolType);
			return expr;
		}

		static FuClassType CreateClassPtr(FuClass klass, FuToken ptrModifier, bool nullable)
		{
			FuClassType ptr;
			switch (ptrModifier) {
			case FuToken.EndOfFile:
				ptr = new FuClassType();
				break;
			case FuToken.ExclamationMark:
				ptr = new FuReadWriteClassType();
				break;
			case FuToken.Hash:
				ptr = new FuDynamicPtrType();
				break;
			default:
				throw new NotImplementedException();
			}
			ptr.Class = klass;
			ptr.Nullable = nullable;
			return ptr;
		}

		void FillGenericClass(FuClassType result, FuClass klass, FuAggregateInitializer typeArgExprs)
		{
			List<FuType> typeArgs = new List<FuType>();
			foreach (FuExpr typeArgExpr in typeArgExprs.Items)
				typeArgs.Add(ToType(typeArgExpr, false));
			if (typeArgs.Count != klass.TypeParameterCount) {
				ReportError(typeArgExprs, $"Expected {klass.TypeParameterCount} type arguments for '{klass.Name}', got {typeArgs.Count}");
				return;
			}
			result.Class = klass;
			result.TypeArg0 = typeArgs[0];
			if (typeArgs.Count == 2)
				result.TypeArg1 = typeArgs[1];
		}

		bool ExpectNoPtrModifier(FuExpr expr, FuToken ptrModifier, bool nullable)
		{
			if (ptrModifier != FuToken.EndOfFile)
				ReportError(expr, $"Unexpected {FuLexer.TokenToString(ptrModifier)} on a non-reference type");
			if (nullable) {
				ReportError(expr, "Nullable value types not supported");
				return false;
			}
			return ptrModifier == FuToken.EndOfFile;
		}

		FuType ToBaseType(FuExpr expr, FuToken ptrModifier, bool nullable)
		{
			switch (expr) {
			case FuSymbolReference symbol:
				if (this.Host.Program.TryLookup(symbol.Name, true) is FuType type) {
					symbol.Symbol = type;
					if (type is FuClass klass) {
						if (klass.Id == FuId.MatchClass && ptrModifier != FuToken.EndOfFile)
							ReportError(expr, "Read-write references to the built-in class Match are not supported");
						FuClassType ptr = CreateClassPtr(klass, ptrModifier, nullable);
						if (symbol.Left is FuAggregateInitializer typeArgExprs)
							FillGenericClass(ptr, klass, typeArgExprs);
						else if (symbol.Left != null)
							return PoisonError(expr, "Invalid type");
						else
							ptr.Name = klass.Name;
						ptr.Loc = expr.Loc;
						return ptr;
					}
					else if (symbol.Left != null)
						return PoisonError(expr, "Invalid type");
					if (type.Id == FuId.StringPtrType && nullable) {
						type = this.Host.Program.System.StringNullablePtrType;
						nullable = false;
					}
					else if (type.Id == FuId.RegexOptionsEnum)
						this.Host.Program.RegexOptionsEnum = true;
					return ExpectNoPtrModifier(expr, ptrModifier, nullable) ? type : this.Poison;
				}
				return PoisonError(expr, $"Type '{symbol.Name}' not found");
			case FuCallExpr call:
				if (!ExpectNoPtrModifier(expr, ptrModifier, nullable))
					return this.Poison;
				if (call.Arguments.Count != 0)
					return PoisonError(call, "Expected empty parentheses for storage type");
				if (call.Method.Left is FuAggregateInitializer typeArgExprs2) {
					if (this.Host.Program.TryLookup(call.Method.Name, true) is FuClass klass) {
						FuStorageType storage = new FuStorageType();
						FillGenericClass(storage, klass, typeArgExprs2);
						return storage;
					}
					return PoisonError(typeArgExprs2, $"'{call.Method.Name}' is not a class");
				}
				else if (call.Method.Left != null)
					return PoisonError(expr, "Invalid type");
				if (call.Method.Name == "string")
					return this.Host.Program.System.StringStorageType;
				if (this.Host.Program.TryLookup(call.Method.Name, true) is FuClass klass2) {
					CheckInstantiable(klass2, expr);
					call.Method.Symbol = klass2;
					return new FuStorageType { Class = klass2 };
				}
				return PoisonError(expr, $"Class '{call.Method.Name}' not found");
			default:
				return PoisonError(expr, "Invalid type");
			}
		}

		FuType ToType(FuExpr expr, bool dynamic)
		{
			bool nullable;
			FuToken ptrModifier;
			FuClassType? outerArray = null;
			FuClassType? innerArray = null;
			for (;;) {
				if (expr is FuPostfixExpr question && question.Op == FuToken.QuestionMark) {
					expr = question.Inner!;
					nullable = true;
				}
				else
					nullable = false;
				if (expr is FuPostfixExpr postfix && (postfix.Op == FuToken.ExclamationMark || postfix.Op == FuToken.Hash)) {
					expr = postfix.Inner!;
					ptrModifier = postfix.Op;
				}
				else
					ptrModifier = FuToken.EndOfFile;
				if (expr is FuBinaryExpr binary && binary.Op == FuToken.LeftBracket) {
					if (binary.Right != null) {
						if (!ExpectNoPtrModifier(expr, ptrModifier, nullable))
							return this.Poison;
						FuExpr lengthExpr = VisitExpr(binary.Right!);
						FuArrayStorageType arrayStorage = new FuArrayStorageType { Class = this.Host.Program.System.ArrayStorageClass, TypeArg0 = outerArray, LengthExpr = lengthExpr, Length = 0 };
						if (Coerce(lengthExpr, this.Host.Program.System.IntType) && (!dynamic || binary.Left.IsIndexing())) {
							if (lengthExpr is FuLiteralLong literal) {
								long length = literal.Value;
								if (length < 0)
									ReportError(expr, "Expected non-negative integer");
								else if (length > 2147483647)
									ReportError(expr, "Integer too big");
								else
									arrayStorage.Length = (int) length;
							}
							else
								ReportError(lengthExpr, "Expected constant value");
						}
						outerArray = arrayStorage;
					}
					else {
						FuType elementType = outerArray!;
						outerArray = CreateClassPtr(this.Host.Program.System.ArrayPtrClass, ptrModifier, nullable);
						outerArray!.TypeArg0 = elementType;
					}
					if (innerArray == null)
						innerArray = outerArray;
					expr = binary.Left;
				}
				else
					break;
			}
			FuType baseType = ToBaseType(expr, ptrModifier, nullable);
			if (outerArray == null)
				return baseType;
			innerArray!.TypeArg0 = baseType;
			return outerArray!;
		}

		FuType ResolveType(FuNamedValue def)
		{
			def.Type = ToType(def.TypeExpr!, false);
			return def.Type!;
		}

		void VisitAssert(FuAssert statement)
		{
			statement.Cond = ResolveBool(statement.Cond);
			if (statement.Message != null) {
				statement.Message = VisitExpr(statement.Message!);
				if (!(statement.Message!.Type is FuStringType))
					ReportError(statement.Message!, "The second argument of 'assert' must be a string");
			}
		}

		bool ResolveStatements(List<FuStatement> statements)
		{
			bool reachable = true;
			foreach (FuStatement statement in statements) {
				if (statement is FuConst konst) {
					ResolveConst(konst);
					this.CurrentScope!.Add(konst);
					if (konst.Type is FuArrayStorageType) {
						FuClass klass = (FuClass) GetCurrentContainer();
						FuConst? last = null;
						foreach (FuConst previous in klass.ConstArrays) {
							if (previous.Name == konst.Name && previous.InMethod == konst.InMethod)
								last = previous;
						}
						if (last != null) {
							if (last!.InMethodIndex == 0)
								last!.InMethodIndex = 1;
							konst.InMethodIndex = last!.InMethodIndex + 1;
						}
						klass.ConstArrays.Add(konst);
					}
				}
				else
					VisitStatement(statement);
				if (!reachable) {
					ReportError(statement, "Unreachable statement");
					return false;
				}
				reachable = statement.CompletesNormally();
			}
			return reachable;
		}

		void CheckInitialized(FuVar def)
		{
			if (def.Type == this.Poison || def.IsAssigned)
				return;
			if (def.Type is FuStorageType ? !(def.Type is FuArrayStorageType) && def.Value is FuLiteralNull : def.Value == null)
				ReportError(def, "Uninitialized variable");
		}

		void VisitBlock(FuBlock statement)
		{
			OpenScope(statement);
			statement.SetCompletesNormally(ResolveStatements(statement.Statements));
			for (FuSymbol? symbol = statement.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuVar def)
					CheckInitialized(def);
			}
			CloseScope();
		}

		void ResolveLoopCond(FuLoop statement)
		{
			if (statement.Cond != null) {
				statement.Cond = ResolveBool(statement.Cond!);
				statement.SetCompletesNormally(!(statement.Cond is FuLiteralTrue));
			}
			else
				statement.SetCompletesNormally(false);
		}

		void VisitDoWhile(FuDoWhile statement)
		{
			OpenScope(statement);
			ResolveLoopCond(statement);
			VisitStatement(statement.Body);
			CloseScope();
		}

		void VisitFor(FuFor statement)
		{
			OpenScope(statement);
			if (statement.Init != null)
				VisitStatement(statement.Init!);
			ResolveLoopCond(statement);
			if (statement.Advance != null)
				VisitStatement(statement.Advance!);
			if (statement.Init is FuVar indVar && indVar.Type is FuIntegerType && indVar.Value != null && statement.Cond is FuBinaryExpr cond && cond.Left.IsReferenceTo(indVar) && (cond.Right is FuLiteral || (cond.Right is FuSymbolReference limitSymbol && limitSymbol.Symbol is FuVar)) && statement.Advance != null) {
				long step = 0;
				switch (statement.Advance) {
				case FuUnaryExpr unary when unary.Inner != null && unary.Inner!.IsReferenceTo(indVar):
					switch (unary.Op) {
					case FuToken.Increment:
						step = 1;
						break;
					case FuToken.Decrement:
						step = -1;
						break;
					default:
						break;
					}
					break;
				case FuBinaryExpr binary when binary.Left.IsReferenceTo(indVar) && binary.Right is FuLiteralLong literalStep:
					switch (binary.Op) {
					case FuToken.AddAssign:
						step = literalStep.Value;
						break;
					case FuToken.SubAssign:
						step = -literalStep.Value;
						break;
					default:
						break;
					}
					break;
				default:
					break;
				}
				if ((step > 0 && (cond.Op == FuToken.Less || cond.Op == FuToken.LessOrEqual)) || (step < 0 && (cond.Op == FuToken.Greater || cond.Op == FuToken.GreaterOrEqual))) {
					statement.IsRange = true;
					statement.RangeStep = step;
					statement.IsIndVarUsed = false;
				}
			}
			VisitStatement(statement.Body);
			if (statement.Init is FuVar initVar)
				CheckInitialized(initVar);
			CloseScope();
		}

		void VisitForeach(FuForeach statement)
		{
			OpenScope(statement);
			FuVar element = statement.GetVar();
			ResolveType(element);
			statement.Collection = VisitExpr(statement.Collection);
			if (statement.Collection != this.Poison) {
				if (statement.Collection.Type is FuClassType klass) {
					switch (klass.Class.Id) {
					case FuId.StringClass:
						if (statement.Count() != 1 || !element.Type!.IsAssignableFrom(this.Host.Program.System.IntType))
							ReportError(element.TypeExpr!, "Expected 'int' iterator variable");
						break;
					case FuId.ArrayStorageClass:
					case FuId.ListClass:
					case FuId.HashSetClass:
					case FuId.SortedSetClass:
						if (statement.Count() != 1)
							ReportError(statement.GetValueVar(), "Expected one iterator variable");
						else if (!element.Type!.IsAssignableFrom(klass.GetElementType()))
							ReportError(element.TypeExpr!, $"Cannot convert '{klass.GetElementType()}' to '{element.Type}'");
						break;
					case FuId.DictionaryClass:
					case FuId.SortedDictionaryClass:
					case FuId.OrderedDictionaryClass:
						if (statement.Count() != 2)
							ReportError(element, "Expected '(TKey key, TValue value)' iterator");
						else {
							FuVar value = statement.GetValueVar();
							ResolveType(value);
							if (!element.Type!.IsAssignableFrom(klass.GetKeyType()))
								ReportError(element, $"Cannot convert '{klass.GetKeyType()}' to '{element.Type}'");
							if (!value.Type!.IsAssignableFrom(klass.GetValueType()))
								ReportError(value, $"Cannot convert '{klass.GetValueType()}' to '{value.Type}'");
						}
						break;
					default:
						ReportError(statement.Collection, $"'foreach' invalid on '{klass.Class.Name}'");
						break;
					}
				}
				else
					ReportError(statement.Collection, $"'foreach' invalid on '{statement.Collection.Type}'");
			}
			statement.SetCompletesNormally(true);
			VisitStatement(statement.Body);
			CloseScope();
		}

		void VisitIf(FuIf statement)
		{
			statement.Cond = ResolveBool(statement.Cond);
			VisitStatement(statement.OnTrue);
			if (statement.OnFalse != null) {
				VisitStatement(statement.OnFalse!);
				statement.SetCompletesNormally(statement.OnTrue.CompletesNormally() || statement.OnFalse!.CompletesNormally());
			}
			else
				statement.SetCompletesNormally(true);
		}

		void VisitLock(FuLock statement)
		{
			statement.Lock = VisitExpr(statement.Lock);
			Coerce(statement.Lock, this.Host.Program.System.LockPtrType);
			VisitStatement(statement.Body);
		}

		void VisitReturn(FuReturn statement)
		{
			if (this.CurrentMethod!.Type!.Id == FuId.VoidType) {
				if (statement.Value != null)
					ReportError(statement.Value!, "Void method cannot return a value");
			}
			else if (statement.Value == null)
				ReportError(statement, "Missing return value");
			else {
				OpenScope(statement);
				statement.Value = VisitExpr(statement.Value!);
				CoercePermanent(statement.Value!, this.CurrentMethod!.Type!);
				if (this.CurrentMethod!.Type is FuDynamicPtrType)
					statement.Value!.SetShared();
				if (statement.Value is FuSymbolReference symbol && symbol.Symbol is FuVar local && ((local.Type!.IsFinal() && !(this.CurrentMethod!.Type is FuStorageType)) || (local.Type!.Id == FuId.StringStorageType && this.CurrentMethod!.Type!.Id != FuId.StringStorageType)))
					ReportError(symbol, "Returning dangling reference to local storage");
				CloseScope();
			}
		}

		void ResolveCaseType(FuSwitch statement, FuClassType switchPtr, FuExpr value)
		{
			switch (VisitExpr(value, true)) {
			case FuLiteralNull:
				break;
			case FuSymbolReference symbol when symbol.Symbol is FuClass klass:
				CheckIsHierarchy(switchPtr, statement.Value, klass, value, "case", "always match", "never match");
				break;
			case FuVar def:
				CheckIsVar(statement.Value, def, def, "case", "always match", "never match");
				break;
			default:
				ReportError(value, "Expected 'case Class'");
				break;
			}
		}

		void VisitSwitch(FuSwitch statement)
		{
			OpenScope(statement);
			statement.Value = VisitExpr(statement.Value);
			if (statement.Value != this.Poison && statement.Value.Type != this.Poison) {
				switch (statement.Value.Type) {
				case FuIntegerType i when i.Id != FuId.LongType:
					break;
				case FuEnum:
					break;
				case FuClassType klass when !(klass is FuStorageType):
					break;
				default:
					ReportError(statement.Value, $"'switch' on type '{statement.Value.Type}' - expected 'int', 'enum', 'string' or object reference");
					break;
				}
			}
			statement.SetCompletesNormally(false);
			foreach (FuCase kase in statement.Cases) {
				if (statement.Value != this.Poison) {
					for (int i = 0; i < kase.Values.Count; i++) {
						FuExpr value = kase.Values[i];
						if (statement.Value.Type is FuClassType switchPtr && switchPtr.Class.Id != FuId.StringClass) {
							if (value is FuBinaryExpr when1 && when1.Op == FuToken.When) {
								ResolveCaseType(statement, switchPtr, when1.Left);
								when1.Right = ResolveBool(when1.Right!);
							}
							else
								ResolveCaseType(statement, switchPtr, value);
						}
						else if (value is FuBinaryExpr when1 && when1.Op == FuToken.When) {
							when1.Left = FoldConst(when1.Left);
							Coerce(when1.Left, statement.Value.Type!);
							when1.Right = ResolveBool(when1.Right!);
						}
						else {
							kase.Values[i] = FoldConst(value);
							Coerce(kase.Values[i], statement.Value.Type!);
						}
					}
				}
				if (ResolveStatements(kase.Body))
					ReportError(kase.Body[^1], "'case' must end with 'break', 'continue', 'return' or 'throw'");
			}
			if (statement.DefaultBody.Count > 0) {
				bool reachable = ResolveStatements(statement.DefaultBody);
				if (reachable)
					ReportError(statement.DefaultBody[^1], "'default' must end with 'break', 'continue', 'return' or 'throw'");
			}
			CloseScope();
		}

		void ResolveException(FuSymbolReference symbol)
		{
			if (VisitSymbolReference(symbol) is FuSymbolReference && symbol.Symbol is FuClass && symbol.Symbol!.Id == FuId.ExceptionClass) {
			}
			else
				ReportError(symbol, "Expected an exception class");
		}

		void VisitThrow(FuThrow statement)
		{
			ResolveException(statement.Class);
			if (statement.Class.Symbol is FuClass klass && !MethodHasThrows(this.CurrentMethod!, klass))
				ReportError(statement, $"Method must be marked 'throws {klass.Name}'");
			if (statement.Message != null) {
				statement.Message = VisitExpr(statement.Message!);
				if (!(statement.Message!.Type is FuStringType))
					ReportError(statement.Message!, "Exception accepts a string argument");
			}
		}

		void VisitWhile(FuWhile statement)
		{
			OpenScope(statement);
			ResolveLoopCond(statement);
			VisitStatement(statement.Body);
			CloseScope();
		}

		void VisitStatement(FuStatement statement)
		{
			switch (statement) {
			case FuAssert asrt:
				VisitAssert(asrt);
				break;
			case FuBlock block:
				VisitBlock(block);
				break;
			case FuBreak brk:
				brk.LoopOrSwitch.SetCompletesNormally(true);
				break;
			case FuContinue:
			case FuNative:
				break;
			case FuDoWhile doWhile:
				VisitDoWhile(doWhile);
				break;
			case FuFor forLoop:
				VisitFor(forLoop);
				break;
			case FuForeach foreachLoop:
				VisitForeach(foreachLoop);
				break;
			case FuIf ifStatement:
				VisitIf(ifStatement);
				break;
			case FuLock lockStatement:
				VisitLock(lockStatement);
				break;
			case FuReturn ret:
				VisitReturn(ret);
				break;
			case FuSwitch switchStatement:
				VisitSwitch(switchStatement);
				break;
			case FuThrow throwStatement:
				VisitThrow(throwStatement);
				break;
			case FuWhile whileStatement:
				VisitWhile(whileStatement);
				break;
			case FuExpr expr:
				VisitExpr(expr);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		FuExpr FoldConst(FuExpr expr)
		{
			expr = VisitExpr(expr);
			if (!expr.IsConst(false))
				ReportError(expr, "Expected constant value");
			return expr;
		}

		int FoldConstInt(FuExpr expr)
		{
			if (FoldConst(expr) is FuLiteralLong literal) {
				long l = literal.Value;
				if (l < -2147483648 || l > 2147483647) {
					ReportError(expr, "Only 32-bit ranges supported");
					return 0;
				}
				return (int) l;
			}
			ReportError(expr, "Expected integer");
			return 0;
		}

		void CheckConstInitializer(FuConst konst, FuType type, FuExpr value)
		{
			if (value == this.Poison)
				return;
			if (value.IsConst(false))
				Coerce(value, type);
			else
				ReportError(konst.Value!, $"Value for constant '{konst.Name}' is not constant");
		}

		void ResolveConst(FuConst konst)
		{
			switch (konst.VisitStatus) {
			case FuVisitStatus.NotYet:
				break;
			case FuVisitStatus.InProgress:
				konst.Value = PoisonError(konst, $"Circular dependency in value of constant '{konst.Name}'");
				konst.VisitStatus = FuVisitStatus.Done;
				return;
			case FuVisitStatus.Done:
				return;
			}
			konst.VisitStatus = FuVisitStatus.InProgress;
			if (!(this.CurrentScope is FuEnum))
				ResolveType(konst);
			konst.Value = VisitExpr(konst.Value!);
			if (konst.Value is FuAggregateInitializer coll) {
				if (konst.Type is FuClassType array) {
					FuType elementType = array.GetElementType();
					if (array is FuArrayStorageType arrayStg) {
						if (arrayStg.Length != coll.Items.Count)
							ReportError(konst, $"Declared {arrayStg.Length} elements, initialized {coll.Items.Count}");
					}
					else if (array is FuReadWriteClassType)
						ReportError(konst, "Invalid constant type");
					else
						konst.Type = new FuArrayStorageType { Class = this.Host.Program.System.ArrayStorageClass, TypeArg0 = elementType, Length = coll.Items.Count };
					coll.Type = konst.Type;
					foreach (FuExpr item in coll.Items)
						CheckConstInitializer(konst, elementType, item);
				}
				else
					ReportError(konst, $"Array initializer for scalar constant '{konst.Name}'");
			}
			else if (this.CurrentScope is FuEnum && konst.Value!.Type is FuRangeType && konst.Value is FuLiteral) {
			}
			else
				CheckConstInitializer(konst, konst.Type!, konst.Value!);
			konst.InMethod = this.CurrentMethod;
			konst.VisitStatus = FuVisitStatus.Done;
		}

		void ResolveConsts(FuContainerType container)
		{
			this.CurrentScope = container;
			switch (container) {
			case FuClass klass:
				for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
					if (symbol is FuConst konst)
						ResolveConst(konst);
				}
				break;
			case FuEnum enu:
				FuConst? previous = null;
				for (FuSymbol? symbol = enu.First; symbol != null; symbol = symbol!.Next) {
					if (symbol is FuConst konst) {
						if (konst.Value != null) {
							ResolveConst(konst);
							enu.HasExplicitValue = true;
						}
						else
							konst.Value = new FuImplicitEnumValue { Value = previous == null ? 0 : previous!.Value!.IntValue() + 1 };
						previous = konst;
					}
				}
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void ResolveTypes(FuClass klass)
		{
			this.CurrentScope = klass;
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				switch (symbol) {
				case FuField field:
					ResolveType(field);
					if (field.Visibility != FuVisibility.Protected)
						InitUnique(field);
					break;
				case FuMethod method:
					if (method.TypeExpr == this.Host.Program.System.VoidType)
						method.Type = this.Host.Program.System.VoidType;
					else
						ResolveType(method);
					if (method.Name == "ToString" && method.CallType != FuCallType.Static && method.Parameters.Count() == 1)
						method.Id = FuId.ClassToString;
					for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
						ResolveType(param!);
						if (param!.Value != null) {
							param!.Value = FoldConst(param!.Value!);
							Coerce(param!.Value!, param!.Type!);
						}
					}
					if (method.Name == "Main") {
						if (method.Visibility != FuVisibility.Public || method.CallType != FuCallType.Static)
							ReportError(method, "'Main' method must be 'public static'");
						if (method.Type!.Id != FuId.VoidType && method.Type!.Id != FuId.IntType)
							ReportError(method.TypeExpr!, "'Main' method must return 'void' or 'int'");
						switch (method.GetParametersCount()) {
						case 0:
							break;
						case 1:
							FuVar args = method.FirstParameter()!;
							if (args.Type is FuClassType argsType && argsType.IsArray() && !(argsType is FuReadWriteClassType) && !argsType.Nullable) {
								FuType argsElement = argsType.GetElementType();
								if (argsElement.Id == FuId.StringPtrType && !argsElement.Nullable && args.Value == null) {
									args.Type = new FuArrayStorageType { Id = FuId.MainArgsType, Class = this.Host.Program.System.ArrayStorageClass, TypeArg0 = argsElement };
									break;
								}
							}
							ReportError(args, "'Main' method parameter must be 'string[]'");
							break;
						default:
							ReportError(method, "'Main' method must have no parameters or one 'string[]' parameter");
							break;
						}
						if (this.Host.Program.Main != null)
							ReportError(method, "Duplicate 'Main' method");
						else {
							method.Id = FuId.Main;
							this.Host.Program.Main = method;
						}
					}
					foreach (FuSymbolReference exception in method.Throws)
						ResolveException(exception);
					break;
				default:
					break;
				}
			}
		}

		void ResolveCode(FuClass klass)
		{
			if (klass.Constructor != null) {
				this.CurrentScope = klass.Constructor!.Parameters;
				this.CurrentMethod = klass.Constructor;
				VisitStatement(klass.Constructor!.Body!);
				this.CurrentMethod = null;
			}
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				FuSymbol? baseSymbol = klass.Parent!.TryLookup(symbol!.Name, false);
				if (baseSymbol == symbol)
					baseSymbol = null;
				switch (symbol) {
				case FuField field:
					if (field.Value != null) {
						field.Value = VisitExpr(field.Value!);
						if (!field.IsAssignableStorage())
							CoercePermanent(field.Value!, field.Type is FuArrayStorageType array ? array.GetElementType() : field.Type!);
					}
					break;
				case FuMethod method:
					if (method.CallType != FuCallType.Abstract) {
						if (method.CallType == FuCallType.Override || method.CallType == FuCallType.Sealed) {
							if (baseSymbol is FuMethod baseMethod) {
								if (!baseMethod.IsAbstractVirtualOrOverride())
									ReportError(method, "Base method is not abstract or virtual");
								else if (method.Visibility != baseMethod.Visibility)
									ReportError(method, "Access modifier different from the overridden method");
								else if (method.IsMutator() != baseMethod.IsMutator()) {
									if (method.IsMutator())
										ReportError(method, "Mutating method cannot override a non-mutating method");
									else
										ReportError(method, "Non-mutating method cannot override a mutating method");
								}
								if (!method.Type!.EqualsType(baseMethod.Type!))
									ReportError(method.TypeExpr!, "Base method has a different return type");
								FuVar? baseParam = baseMethod.FirstParameter();
								for (FuVar? param = method.FirstParameter();; param = param!.NextVar()) {
									if (param == null) {
										if (baseParam != null)
											ReportError(method, "Fewer parameters than the overridden method");
										break;
									}
									if (baseParam == null) {
										ReportError(param!, "More parameters than the overridden method");
										break;
									}
									if (!param!.Type!.EqualsType(baseParam!.Type!)) {
										ReportError(param!.TypeExpr!, "Base method has a different parameter type");
										break;
									}
									baseParam = baseParam!.NextVar();
								}
								baseMethod.Calls.Add(method);
							}
							else
								ReportError(method, "No method to override");
							baseSymbol = null;
						}
						this.CurrentScope = method.Parameters;
						this.CurrentMethod = method;
						VisitStatement(method.Body!);
						if (method.Type!.Id != FuId.VoidType && method.Body!.CompletesNormally())
							ReportError(method, "Method can complete without a return value");
						this.CurrentMethod = null;
					}
					break;
				default:
					break;
				}
				if (baseSymbol is FuMember baseMember && baseMember.Visibility != FuVisibility.Private) {
					if (symbol is FuMethod && baseSymbol is FuMethod)
						ReportError(symbol!, $"Method defined in base class '{baseSymbol!.Parent!.Name}'. Did you mean 'override'?");
					else
						ReportError(symbol!, $"Duplicate definition of '{symbol!.Name}' in base class '{baseSymbol!.Parent!.Name}'");
				}
			}
		}

		static void MarkMethodLive(FuMethodBase method)
		{
			if (method.IsLive)
				return;
			method.IsLive = true;
			foreach (FuMethod called in method.Calls)
				MarkMethodLive(called);
		}

		static void MarkClassLive(FuClass klass)
		{
			if (klass.IsPublic) {
				for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
					if (symbol is FuMethod method && (method.Visibility == FuVisibility.Public || method.Visibility == FuVisibility.Protected))
						MarkMethodLive(method);
				}
			}
			if (klass.Constructor != null)
				MarkMethodLive(klass.Constructor!);
		}

		public void Process()
		{
			FuProgram program = this.Host.Program;
			for (FuSymbol? type = program.First; type != null; type = type!.Next) {
				if (type is FuClass klass)
					ResolveBase(klass);
			}
			foreach (FuClass klass in program.Classes)
				CheckBaseCycle(klass);
			for (FuSymbol? type = program.First; type != null; type = type!.Next) {
				FuContainerType container = (FuContainerType) type!;
				ResolveConsts(container);
			}
			foreach (FuClass klass in program.Classes)
				ResolveTypes(klass);
			foreach (FuClass klass in program.Classes)
				ResolveCode(klass);
			foreach (FuClass klass in program.Classes)
				MarkClassLive(klass);
		}
	}

	public abstract class GenHost : FuSemaHost
	{

		public abstract TextWriter CreateFile(string? directory, string filename);

		public abstract void CloseFile();
	}

	public abstract class GenBase : FuVisitor
	{

		GenHost Host = null!;

		TextWriter Writer = null!;

		readonly StringWriter StringWriter = new StringWriter();

		protected int Indent = 0;

		protected bool AtLineStart = true;

		bool AtChildStart = false;

		bool InChildBlock = false;

		protected bool InHeaderFile = false;

		readonly SortedDictionary<string, bool> Includes = new SortedDictionary<string, bool>();

		protected FuMethodBase? CurrentMethod = null;

		protected readonly HashSet<FuContainerType> WrittenTypes = new HashSet<FuContainerType>();

		protected readonly List<FuSwitch> SwitchesWithGoto = new List<FuSwitch>();

		protected readonly List<FuExpr> CurrentTemporaries = new List<FuExpr>();

		public void SetHost(GenHost host)
		{
			this.Host = host;
		}

		protected abstract string GetTargetName();

		void ReportError(FuStatement statement, string message)
		{
			this.Host.ReportStatementError(statement, message);
		}

		protected void NotSupported(FuStatement statement, string feature)
		{
			ReportError(statement, $"{feature} not supported when targeting {GetTargetName()}");
		}

		protected void NotYet(FuStatement statement, string feature)
		{
			ReportError(statement, $"{feature} not supported yet when targeting {GetTargetName()}");
		}

		protected virtual void StartLine()
		{
			if (this.AtLineStart) {
				if (this.AtChildStart) {
					this.AtChildStart = false;
					this.Writer.Write('\n');
					this.Indent++;
				}
				for (int i = 0; i < this.Indent; i++)
					this.Writer.Write('\t');
				this.AtLineStart = false;
			}
		}

		protected void WriteChar(int c)
		{
			StartLine();
			this.Writer.Write(new Rune(c));
		}

		protected void Write(string s)
		{
			StartLine();
			this.Writer.Write(s);
		}

		internal override void VisitLiteralNull()
		{
			Write("null");
		}

		internal override void VisitLiteralFalse()
		{
			Write("false");
		}

		internal override void VisitLiteralTrue()
		{
			Write("true");
		}

		internal override void VisitLiteralLong(long i, FuPriority parent)
		{
			this.Writer.Write(i);
		}

		internal override void VisitLiteralHex(long i)
		{
			this.Writer.Write($"0x{i:x}");
		}

		protected virtual int GetLiteralChars() => 0;

		internal override void VisitLiteralChar(int c)
		{
			if (c < GetLiteralChars()) {
				WriteChar('\'');
				switch (c) {
				case '\n':
					Write("\\n");
					break;
				case '\r':
					Write("\\r");
					break;
				case '\t':
					Write("\\t");
					break;
				case '\'':
					Write("\\'");
					break;
				case '\\':
					Write("\\\\");
					break;
				default:
					WriteChar(c);
					break;
				}
				WriteChar('\'');
			}
			else
				this.Writer.Write(c);
		}

		internal override void VisitLiteralDouble(double value)
		{
			string s = $"{value}";
			Write(s);
			foreach (int c in s) {
				switch (c) {
				case '-':
				case '0':
				case '1':
				case '2':
				case '3':
				case '4':
				case '5':
				case '6':
				case '7':
				case '8':
				case '9':
					break;
				default:
					return;
				}
			}
			Write(".0");
		}

		internal override void VisitLiteralString(string value)
		{
			WriteChar('"');
			Write(value);
			WriteChar('"');
		}

		void WriteLowercaseChar(int c)
		{
			if (c >= 'A' && c <= 'Z')
				c += 0x20;
			this.Writer.Write((char) c);
		}

		void WriteUppercaseChar(int c)
		{
			if (c >= 'a' && c <= 'z')
				c -= 0x20;
			this.Writer.Write((char) c);
		}

		protected void WriteLowercase(string s)
		{
			StartLine();
			foreach (int c in s)
				WriteLowercaseChar(c);
		}

		protected void WriteCamelCase(string s)
		{
			StartLine();
			WriteLowercaseChar(s[0]);
			this.Writer.Write(s.Substring(1));
		}

		protected void WritePascalCase(string s)
		{
			StartLine();
			WriteUppercaseChar(s[0]);
			this.Writer.Write(s.Substring(1));
		}

		protected void WriteUppercaseWithUnderscores(string s)
		{
			StartLine();
			bool first = true;
			foreach (int c in s) {
				if (!first && c >= 'A' && c <= 'Z') {
					this.Writer.Write('_');
					this.Writer.Write((char) c);
				}
				else
					WriteUppercaseChar(c);
				first = false;
			}
		}

		protected void WriteLowercaseWithUnderscores(string s)
		{
			StartLine();
			bool first = true;
			foreach (int c in s) {
				if (c >= 'A' && c <= 'Z') {
					if (!first)
						this.Writer.Write('_');
					WriteLowercaseChar(c);
				}
				else
					this.Writer.Write((char) c);
				first = false;
			}
		}

		protected void WriteNewLine()
		{
			this.Writer.Write('\n');
			this.AtLineStart = true;
		}

		protected void WriteCharLine(int c)
		{
			WriteChar(c);
			WriteNewLine();
		}

		protected void WriteLine(string s)
		{
			Write(s);
			WriteNewLine();
		}

		protected void WriteUppercaseConstName(FuConst konst)
		{
			if (konst.InMethod != null) {
				WriteUppercaseWithUnderscores(konst.InMethod!.Name);
				WriteChar('_');
			}
			WriteUppercaseWithUnderscores(konst.Name);
			if (konst.InMethodIndex > 0) {
				WriteChar('_');
				VisitLiteralLong(konst.InMethodIndex, FuPriority.Primary);
			}
		}

		protected abstract void WriteName(FuSymbol symbol);

		protected virtual void WriteBanner()
		{
			WriteLine("// Generated automatically with \"fut\". Do not edit.");
		}

		protected void CreateFile(string? directory, string filename)
		{
			this.Writer = this.Host.CreateFile(directory, filename);
			WriteBanner();
		}

		protected void CloseFile()
		{
			this.Host.CloseFile();
		}

		protected void OpenStringWriter()
		{
			this.Writer = this.StringWriter;
		}

		protected void CloseStringWriter()
		{
			this.Writer.Write(this.StringWriter.ToString());
			this.StringWriter.GetStringBuilder().Clear();
		}

		protected void Include(string name)
		{
			if (!this.Includes.ContainsKey(name))
				this.Includes[name] = this.InHeaderFile;
		}

		protected void WriteIncludes(string prefix, string suffix)
		{
			foreach ((string name, bool inHeaderFile) in this.Includes) {
				if (inHeaderFile == this.InHeaderFile) {
					Write(prefix);
					Write(name);
					WriteLine(suffix);
				}
			}
			if (!this.InHeaderFile)
				this.Includes.Clear();
		}

		protected virtual void StartDocLine()
		{
			Write(" * ");
		}

		protected void WriteXmlDoc(string text, bool multiline)
		{
			int last = 0;
			foreach (int c in text) {
				switch (c) {
				case '&':
					Write("&amp;");
					break;
				case '<':
					Write("&lt;");
					break;
				case '>':
					Write("&gt;");
					break;
				case '*':
					if (multiline && last == '/')
						Write("&#42;");
					else
						WriteChar(c);
					break;
				case '/':
					if (multiline && last == '*')
						Write("&#47;");
					else
						WriteChar(c);
					break;
				default:
					WriteChar(c);
					break;
				}
				last = c;
			}
		}

		protected virtual void WriteDocCode(string s)
		{
			WriteXmlDoc(s, true);
		}

		protected virtual void WriteDocPara(FuDocPara para, bool many)
		{
			if (many) {
				WriteNewLine();
				Write(" * <p>");
			}
			foreach (FuDocInline inline in para.Children) {
				switch (inline) {
				case FuDocText text:
					WriteXmlDoc(text.Text, true);
					break;
				case FuDocCode code:
					Write("<code>");
					WriteDocCode(code.Text);
					Write("</code>");
					break;
				case FuDocLine:
					WriteNewLine();
					StartDocLine();
					break;
				default:
					throw new NotImplementedException();
				}
			}
		}

		protected virtual void WriteDocList(FuDocList list)
		{
			WriteNewLine();
			WriteLine(" * <ul>");
			foreach (FuDocPara item in list.Items) {
				Write(" * <li>");
				WriteDocPara(item, false);
				WriteLine("</li>");
			}
			Write(" * </ul>");
		}

		protected void WriteDocBlock(FuDocBlock block, bool many)
		{
			switch (block) {
			case FuDocPara para:
				WriteDocPara(para, many);
				break;
			case FuDocList list:
				WriteDocList(list);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected void WriteContent(FuCodeDoc doc)
		{
			StartDocLine();
			WriteDocPara(doc.Summary, false);
			WriteNewLine();
			if (doc.Details.Count > 0) {
				StartDocLine();
				if (doc.Details.Count == 1)
					WriteDocBlock(doc.Details[0], false);
				else {
					foreach (FuDocBlock block in doc.Details)
						WriteDocBlock(block, true);
				}
				WriteNewLine();
			}
		}

		protected virtual void WriteDoc(FuCodeDoc? doc)
		{
			if (doc != null) {
				WriteLine("/**");
				WriteContent(doc!);
				WriteLine(" */");
			}
		}

		protected virtual void WriteSelfDoc(FuMethod method)
		{
		}

		protected virtual void WriteParameterDoc(FuVar param, bool first)
		{
			Write(" * @param ");
			WriteName(param);
			WriteChar(' ');
			WriteDocPara(param.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected virtual void WriteReturnDoc(FuMethod method)
		{
		}

		protected virtual void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
			Write(" * @throws ");
			WriteExceptionClass(decl.Symbol!);
			WriteChar(' ');
			WriteDocPara(decl.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected void WriteParametersAndThrowsDoc(FuMethod method)
		{
			bool first = true;
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				if (param!.Documentation != null) {
					WriteParameterDoc(param!, first);
					first = false;
				}
			}
			WriteReturnDoc(method);
			foreach (FuThrowsDeclaration decl in method.Throws) {
				if (decl.Documentation != null)
					WriteThrowsDoc(decl);
			}
		}

		protected void WriteMethodDoc(FuMethod method)
		{
			if (method.Documentation == null)
				return;
			WriteLine("/**");
			WriteContent(method.Documentation!);
			WriteSelfDoc(method);
			WriteParametersAndThrowsDoc(method);
			WriteLine(" */");
		}

		protected void WriteTopLevelNatives(FuProgram program)
		{
			foreach (string content in program.TopLevelNatives)
				Write(content);
		}

		protected void OpenBlock()
		{
			WriteCharLine('{');
			this.Indent++;
		}

		protected void CloseBlock()
		{
			this.Indent--;
			WriteCharLine('}');
		}

		protected virtual void EndStatement()
		{
			WriteCharLine(';');
		}

		protected void WriteComma(int i)
		{
			if (i > 0) {
				if ((i & 15) == 0) {
					WriteCharLine(',');
					WriteChar('\t');
				}
				else
					Write(", ");
			}
		}

		protected void WriteBytes(List<byte> content)
		{
			int i = 0;
			foreach (int b in content) {
				WriteComma(i++);
				VisitLiteralLong(b, FuPriority.Argument);
			}
		}

		protected virtual FuId GetTypeId(FuType type, bool promote) => promote && type is FuRangeType ? FuId.IntType : type.Id;

		protected abstract void WriteTypeAndName(FuNamedValue value);

		protected virtual void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol is FuField)
				Write("this.");
			WriteName(symbol);
		}

		protected void WriteDoubling(string s, int doubled)
		{
			foreach (int c in s) {
				if (c == doubled)
					WriteChar(c);
				WriteChar(c);
			}
		}

		protected void WriteDoublingBraces(string s)
		{
			foreach (int c in s) {
				if (c == '{' || c == '}')
					WriteChar(c);
				WriteChar(c);
			}
		}

		protected virtual void WritePrintfWidth(FuInterpolatedPart part)
		{
			if (part.WidthExpr != null)
				VisitLiteralLong(part.Width, FuPriority.Primary);
			if (part.Precision >= 0) {
				WriteChar('.');
				VisitLiteralLong(part.Precision, FuPriority.Primary);
			}
		}

		static int GetPrintfFormat(FuType type, int format)
		{
			switch (type) {
			case FuIntegerType:
				switch (format) {
				case 'X':
				case 'x':
					return format;
				case 'U':
				case 'u':
					return 'c';
				default:
					return 'd';
				}
			case FuNumericType:
				switch (format) {
				case 'E':
				case 'e':
				case 'f':
				case 'G':
					return format;
				case 'F':
					return 'f';
				default:
					return 'g';
				}
			case FuClassType:
				return 's';
			default:
				throw new NotImplementedException();
			}
		}

		protected virtual void WritePrintfPartFormat(FuInterpolatedPart part)
		{
			WritePrintfWidth(part);
			WriteChar(GetPrintfFormat(part.Argument.Type!, part.Format));
		}

		protected void WritePrintfFormat(FuInterpolatedString expr)
		{
			foreach (FuInterpolatedPart part in expr.Parts) {
				WriteDoubling(part.Prefix, '%');
				WriteChar('%');
				WritePrintfPartFormat(part);
			}
			WriteDoubling(expr.Suffix, '%');
		}

		protected void WritePyFormat(FuInterpolatedPart part)
		{
			if (part.WidthExpr != null || part.Precision >= 0 || (part.Format != ' ' && part.Format != 'D'))
				WriteChar(':');
			if (part.WidthExpr != null) {
				if (part.Width >= 0) {
					if (!(part.Argument.Type is FuNumericType))
						WriteChar('>');
					VisitLiteralLong(part.Width, FuPriority.Primary);
				}
				else {
					WriteChar('<');
					VisitLiteralLong(-part.Width, FuPriority.Primary);
				}
			}
			if (part.Precision >= 0) {
				WriteChar(part.Argument.Type is FuIntegerType ? '0' : '.');
				VisitLiteralLong(part.Precision, FuPriority.Primary);
			}
			switch (part.Format) {
			case ' ':
			case 'D':
				break;
			case 'U':
			case 'u':
				WriteChar('c');
				break;
			default:
				WriteChar(part.Format);
				break;
			}
			WriteChar('}');
		}

		protected virtual void WriteInterpolatedStringArg(FuInterpolatedPart part)
		{
			part.Argument.Accept(this, FuPriority.Argument);
		}

		protected void WriteInterpolatedStringArgs(FuInterpolatedString expr)
		{
			foreach (FuInterpolatedPart part in expr.Parts) {
				Write(", ");
				WriteInterpolatedStringArg(part);
			}
		}

		protected void WritePrintf(FuInterpolatedString expr, bool newLine)
		{
			WriteChar('"');
			WritePrintfFormat(expr);
			if (newLine)
				Write("\\n");
			WriteChar('"');
			WriteInterpolatedStringArgs(expr);
			WriteChar(')');
		}

		protected void WritePostfix(FuExpr obj, string s)
		{
			obj.Accept(this, FuPriority.Primary);
			Write(s);
		}

		protected void WriteCall(string function, FuExpr arg0, FuExpr? arg1 = null, FuExpr? arg2 = null)
		{
			Write(function);
			WriteChar('(');
			arg0.Accept(this, FuPriority.Argument);
			if (arg1 != null) {
				Write(", ");
				arg1!.Accept(this, FuPriority.Argument);
				if (arg2 != null) {
					Write(", ");
					arg2!.Accept(this, FuPriority.Argument);
				}
			}
			WriteChar(')');
		}

		protected virtual void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			WriteChar('.');
		}

		protected void WriteMethodCall(FuExpr obj, string method, FuExpr arg0, FuExpr? arg1 = null)
		{
			obj.Accept(this, FuPriority.Primary);
			WriteMemberOp(obj, null);
			WriteCall(method, arg0, arg1);
		}

		protected void WriteInParentheses(List<FuExpr> args)
		{
			WriteChar('(');
			bool first = true;
			foreach (FuExpr arg in args) {
				if (!first)
					Write(", ");
				arg.Accept(this, FuPriority.Argument);
				first = false;
			}
			WriteChar(')');
		}

		protected virtual void WriteSelectValues(FuType type, FuSelectExpr expr)
		{
			WriteCoerced(type, expr.OnTrue, FuPriority.Select);
			Write(" : ");
			WriteCoerced(type, expr.OnFalse, FuPriority.Select);
		}

		protected virtual void WriteCoercedSelect(FuType type, FuSelectExpr expr, FuPriority parent)
		{
			if (parent > FuPriority.Select)
				WriteChar('(');
			expr.Cond.Accept(this, FuPriority.SelectCond);
			Write(" ? ");
			WriteSelectValues(type, expr);
			if (parent > FuPriority.Select)
				WriteChar(')');
		}

		protected virtual void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			expr.Accept(this, parent);
		}

		protected void WriteCoerced(FuType type, FuExpr expr, FuPriority parent)
		{
			if (expr is FuSelectExpr select)
				WriteCoercedSelect(type, select, parent);
			else
				WriteCoercedInternal(type, expr, parent);
		}

		protected virtual void WriteCoercedExpr(FuType type, FuExpr expr)
		{
			WriteCoerced(type, expr, FuPriority.Argument);
		}

		protected virtual void WriteStronglyCoerced(FuType type, FuExpr expr)
		{
			WriteCoerced(type, expr, FuPriority.Argument);
		}

		protected virtual void WriteCoercedLiteral(FuType? type, FuExpr expr)
		{
			expr.Accept(this, FuPriority.Argument);
		}

		protected void WriteCoercedLiterals(FuType? type, List<FuExpr> exprs)
		{
			for (int i = 0; i < exprs.Count; i++) {
				WriteComma(i);
				WriteCoercedLiteral(type, exprs[i]);
			}
		}

		protected void WriteCoercedArgs(FuMethod method, List<FuExpr> args)
		{
			FuVar param = method.FirstParameter()!;
			bool first = true;
			foreach (FuExpr arg in args) {
				if (!first)
					Write(", ");
				first = false;
				WriteStronglyCoerced(param.Type!, arg);
				param = param.NextVar()!;
			}
		}

		protected void WriteCoercedArgsInParentheses(FuMethod method, List<FuExpr> args)
		{
			WriteChar('(');
			WriteCoercedArgs(method, args);
			WriteChar(')');
		}

		protected abstract void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent);

		protected virtual void WriteNewArrayStorage(FuArrayStorageType array)
		{
			WriteNewArray(array.GetElementType(), array.LengthExpr, FuPriority.Argument);
		}

		protected abstract void WriteNew(FuReadWriteClassType klass, FuPriority parent);

		protected void WriteNewStorage(FuType type)
		{
			switch (type) {
			case FuArrayStorageType array:
				WriteNewArrayStorage(array);
				break;
			case FuStorageType storage:
				WriteNew(storage, FuPriority.Argument);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected virtual void WriteArrayStorageInit(FuArrayStorageType array, FuExpr? value)
		{
			Write(" = ");
			WriteNewArrayStorage(array);
		}

		protected virtual void WriteNewWithFields(FuReadWriteClassType type, FuAggregateInitializer init)
		{
			WriteNew(type, FuPriority.Argument);
		}

		protected virtual void WriteStorageInit(FuNamedValue def)
		{
			Write(" = ");
			if (def.Value is FuAggregateInitializer init) {
				FuReadWriteClassType klass = (FuReadWriteClassType) def.Type!;
				WriteNewWithFields(klass, init);
			}
			else
				WriteNewStorage(def.Type!);
		}

		protected virtual void WriteVarInit(FuNamedValue def)
		{
			if (def.Type is FuArrayStorageType array)
				WriteArrayStorageInit(array, def.Value);
			else if (def.Type!.IsFinal() && def.Value is FuLiteralNull) {
			}
			else if (def.Value != null && !(def.Value is FuAggregateInitializer)) {
				Write(" = ");
				WriteCoercedExpr(def.Type!, def.Value!);
			}
			else if (def.Type!.IsFinal() && !(def.Parent is FuParameters))
				WriteStorageInit(def);
		}

		protected virtual void WriteVar(FuNamedValue def)
		{
			WriteTypeAndName(def);
			WriteVarInit(def);
		}

		internal override void VisitVar(FuVar expr)
		{
			WriteVar(expr);
		}

		protected void WriteObjectLiteral(FuAggregateInitializer init, string separator)
		{
			string prefix = " { ";
			foreach (FuExpr item in init.Items) {
				Write(prefix);
				FuBinaryExpr assign = (FuBinaryExpr) item;
				FuSymbolReference field = (FuSymbolReference) assign.Left;
				WriteName(field.Symbol!);
				Write(separator);
				WriteCoerced(assign.Left.Type!, assign.Right!, FuPriority.Argument);
				prefix = ", ";
			}
			Write(" }");
		}

		static FuAggregateInitializer? GetAggregateInitializer(FuNamedValue def)
		{
			FuExpr expr = def.Value!;
			if (expr is FuPrefixExpr unary)
				expr = unary.Inner!;
			return expr is FuAggregateInitializer init ? init : null;
		}

		void WriteAggregateInitField(FuExpr obj, FuExpr item)
		{
			FuBinaryExpr assign = (FuBinaryExpr) item;
			FuSymbolReference field = (FuSymbolReference) assign.Left;
			WriteMemberOp(obj, field);
			WriteName(field.Symbol!);
			Write(" = ");
			WriteCoerced(field.Type!, assign.Right!, FuPriority.Argument);
			EndStatement();
		}

		protected virtual void WriteInitCode(FuNamedValue def)
		{
			FuAggregateInitializer? init = GetAggregateInitializer(def);
			if (init != null) {
				foreach (FuExpr item in init!.Items) {
					WriteLocalName(def, FuPriority.Primary);
					WriteAggregateInitField(def, item);
				}
			}
		}

		protected virtual void DefineIsVar(FuBinaryExpr binary)
		{
			if (binary.Right is FuVar def) {
				EnsureChildBlock();
				WriteVar(def);
				EndStatement();
			}
		}

		protected void WriteArrayElement(FuNamedValue def, int nesting)
		{
			WriteLocalName(def, FuPriority.Primary);
			for (int i = 0; i < nesting; i++) {
				Write("[_i");
				VisitLiteralLong(i, FuPriority.Primary);
				WriteChar(']');
			}
		}

		protected void OpenLoop(string intString, int nesting, int count)
		{
			Write("for (");
			Write(intString);
			Write(" _i");
			VisitLiteralLong(nesting, FuPriority.Primary);
			Write(" = 0; _i");
			VisitLiteralLong(nesting, FuPriority.Primary);
			Write(" < ");
			VisitLiteralLong(count, FuPriority.Rel);
			Write("; _i");
			VisitLiteralLong(nesting, FuPriority.Primary);
			Write("++) ");
			OpenBlock();
		}

		protected void WriteTemporaryName(int id)
		{
			Write("futemp");
			VisitLiteralLong(id, FuPriority.Primary);
		}

		protected bool TryWriteTemporary(FuExpr expr)
		{
			int id = this.CurrentTemporaries.IndexOf(expr);
			if (id < 0)
				return false;
			WriteTemporaryName(id);
			return true;
		}

		protected void WriteResourceName(string name)
		{
			foreach (int c in name)
				WriteChar(FuLexer.IsLetterOrDigit(c) ? c : '_');
		}

		protected abstract void WriteResource(string name, int length);

		internal override void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Increment:
				Write("++");
				break;
			case FuToken.Decrement:
				Write("--");
				break;
			case FuToken.Minus:
				WriteChar('-');
				if (expr.Inner is FuPrefixExpr inner && (inner.Op == FuToken.Minus || inner.Op == FuToken.Decrement))
					WriteChar(' ');
				break;
			case FuToken.Tilde:
				WriteChar('~');
				break;
			case FuToken.ExclamationMark:
				WriteChar('!');
				break;
			case FuToken.New:
				FuDynamicPtrType dynamic = (FuDynamicPtrType) expr.Type!;
				if (TryWriteTemporary(expr))
					return;
				if (dynamic.Class.Id == FuId.ArrayPtrClass)
					WriteNewArray(dynamic.GetElementType(), expr.Inner!, parent);
				else if (expr.Inner is FuAggregateInitializer init)
					WriteNewWithFields(dynamic, init);
				else
					WriteNew(dynamic, parent);
				return;
			case FuToken.Resource:
				FuLiteralString name = (FuLiteralString) expr.Inner!;
				FuArrayStorageType array = (FuArrayStorageType) expr.Type!;
				WriteResource(name.Value, array.Length);
				return;
			default:
				throw new NotImplementedException();
			}
			expr.Inner!.Accept(this, FuPriority.Primary);
		}

		internal override void VisitPostfixExpr(FuPostfixExpr expr, FuPriority parent)
		{
			expr.Inner!.Accept(this, FuPriority.Primary);
			switch (expr.Op) {
			case FuToken.Increment:
				Write("++");
				break;
			case FuToken.Decrement:
				Write("--");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected bool IsWholeArray(FuExpr array, FuExpr offset, FuExpr length) => array.Type is FuArrayStorageType arrayStorage && offset.IsLiteralZero() && length is FuLiteralLong literalLength && arrayStorage.Length == literalLength.Value;

		protected void StartAdd(FuExpr expr)
		{
			if (!expr.IsLiteralZero()) {
				expr.Accept(this, FuPriority.Add);
				Write(" + ");
			}
		}

		protected void WriteAdd(FuExpr left, FuExpr right)
		{
			if (left is FuLiteralLong leftLiteral) {
				long leftValue = leftLiteral.Value;
				if (leftValue == 0) {
					right.Accept(this, FuPriority.Argument);
					return;
				}
				if (right is FuLiteralLong rightLiteral) {
					VisitLiteralLong(leftValue + rightLiteral.Value, FuPriority.Argument);
					return;
				}
			}
			else if (right.IsLiteralZero()) {
				left.Accept(this, FuPriority.Argument);
				return;
			}
			left.Accept(this, FuPriority.Add);
			Write(" + ");
			right.Accept(this, FuPriority.Add);
		}

		protected void WriteStartEnd(FuExpr startIndex, FuExpr length)
		{
			startIndex.Accept(this, FuPriority.Argument);
			Write(", ");
			WriteAdd(startIndex, length);
		}

		protected static bool NeedAddParentheses(FuPriority parent)
		{
			switch (parent) {
			case FuPriority.Or:
			case FuPriority.Xor:
			case FuPriority.And:
			case FuPriority.Shift:
				return true;
			default:
				return parent > FuPriority.Add;
			}
		}

		protected virtual void WriteBinaryOperand(FuExpr expr, FuPriority parent, FuBinaryExpr binary)
		{
			expr.Accept(this, parent);
		}

		protected void WriteBinaryExpr(FuBinaryExpr expr, bool parentheses, FuPriority left, string op, FuPriority right)
		{
			if (parentheses)
				WriteChar('(');
			WriteBinaryOperand(expr.Left, left, expr);
			Write(op);
			WriteBinaryOperand(expr.Right!, right, expr);
			if (parentheses)
				WriteChar(')');
		}

		protected void WriteBinaryExpr2(FuBinaryExpr expr, FuPriority parent, FuPriority child, string op)
		{
			WriteBinaryExpr(expr, parent > child, child, op, child);
		}

		protected static string GetEqOp(bool not) => not ? " != " : " == ";

		protected virtual void WriteEqualOperand(FuExpr expr, FuExpr other)
		{
			expr.Accept(this, FuPriority.Equality);
		}

		protected void WriteEqualExpr(FuExpr? left, FuExpr right, FuPriority parent, string op)
		{
			if (parent > FuPriority.CondAnd)
				WriteChar('(');
			if (left == null)
				Write("fuSwitchValue");
			else
				WriteEqualOperand(left!, right);
			Write(op);
			WriteEqualOperand(right, left!);
			if (parent > FuPriority.CondAnd)
				WriteChar(')');
		}

		protected virtual void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			WriteEqualExpr(left, right, parent, GetEqOp(not));
		}

		protected virtual void WriteRel(FuBinaryExpr expr, FuPriority parent, string op)
		{
			WriteBinaryExpr(expr, parent > FuPriority.CondAnd, FuPriority.Rel, op, FuPriority.Rel);
		}

		protected virtual void WriteAnd(FuBinaryExpr expr, FuPriority parent)
		{
			WriteBinaryExpr(expr, parent > FuPriority.CondAnd && parent != FuPriority.And, FuPriority.And, " & ", FuPriority.And);
		}

		protected virtual void WriteAssignRight(FuBinaryExpr expr)
		{
			WriteCoerced(expr.Left.Type!, expr.Right!, FuPriority.Argument);
		}

		protected virtual void WriteAssign(FuBinaryExpr expr, FuPriority parent)
		{
			if (parent > FuPriority.Assign)
				WriteChar('(');
			expr.Left.Accept(this, FuPriority.Assign);
			Write(" = ");
			WriteAssignRight(expr);
			if (parent > FuPriority.Assign)
				WriteChar(')');
		}

		protected virtual void WriteOpAssignRight(FuBinaryExpr expr)
		{
			expr.Right!.Accept(this, FuPriority.Argument);
		}

		protected virtual void WriteIndexingInfix(FuExpr collection)
		{
		}

		protected void WriteIndexing(FuExpr collection, FuExpr index)
		{
			collection.Accept(this, FuPriority.Primary);
			WriteIndexingInfix(collection);
			WriteChar('[');
			index.Accept(this, FuPriority.Argument);
			WriteChar(']');
		}

		protected virtual void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			WriteIndexing(expr.Left, expr.Right!);
		}

		protected virtual string GetIsOperator() => " is ";

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Plus:
				WriteBinaryExpr(expr, NeedAddParentheses(parent), FuPriority.Add, " + ", FuPriority.Add);
				break;
			case FuToken.Minus:
				WriteBinaryExpr(expr, NeedAddParentheses(parent), FuPriority.Add, " - ", FuPriority.Mul);
				break;
			case FuToken.Asterisk:
				WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Mul, " * ", FuPriority.Primary);
				break;
			case FuToken.Slash:
				WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Mul, " / ", FuPriority.Primary);
				break;
			case FuToken.Mod:
				WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Mul, " % ", FuPriority.Primary);
				break;
			case FuToken.ShiftLeft:
				WriteBinaryExpr(expr, parent > FuPriority.Shift, FuPriority.Shift, " << ", FuPriority.Mul);
				break;
			case FuToken.ShiftRight:
				WriteBinaryExpr(expr, parent > FuPriority.Shift, FuPriority.Shift, " >> ", FuPriority.Mul);
				break;
			case FuToken.Equal:
				WriteEqual(expr.Left, expr.Right!, parent, false);
				break;
			case FuToken.NotEqual:
				WriteEqual(expr.Left, expr.Right!, parent, true);
				break;
			case FuToken.Less:
				WriteRel(expr, parent, " < ");
				break;
			case FuToken.LessOrEqual:
				WriteRel(expr, parent, " <= ");
				break;
			case FuToken.Greater:
				WriteRel(expr, parent, " > ");
				break;
			case FuToken.GreaterOrEqual:
				WriteRel(expr, parent, " >= ");
				break;
			case FuToken.And:
				WriteAnd(expr, parent);
				break;
			case FuToken.Or:
				WriteBinaryExpr2(expr, parent, FuPriority.Or, " | ");
				break;
			case FuToken.Xor:
				WriteBinaryExpr(expr, parent > FuPriority.Xor || parent == FuPriority.Or, FuPriority.Xor, " ^ ", FuPriority.Xor);
				break;
			case FuToken.CondAnd:
				WriteBinaryExpr(expr, parent > FuPriority.CondAnd || parent == FuPriority.CondOr, FuPriority.CondAnd, " && ", FuPriority.CondAnd);
				break;
			case FuToken.CondOr:
				WriteBinaryExpr2(expr, parent, FuPriority.CondOr, " || ");
				break;
			case FuToken.Assign:
				WriteAssign(expr, parent);
				break;
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				if (parent > FuPriority.Assign)
					WriteChar('(');
				expr.Left.Accept(this, FuPriority.Assign);
				WriteChar(' ');
				Write(expr.GetOpString());
				WriteChar(' ');
				WriteOpAssignRight(expr);
				if (parent > FuPriority.Assign)
					WriteChar(')');
				break;
			case FuToken.LeftBracket:
				if (expr.Left.Type is FuStringType)
					WriteCharAt(expr);
				else
					WriteIndexingExpr(expr, parent);
				break;
			case FuToken.Is:
				if (parent > FuPriority.Rel)
					WriteChar('(');
				expr.Left.Accept(this, FuPriority.Rel);
				Write(GetIsOperator());
				switch (expr.Right) {
				case FuSymbolReference symbol:
					WriteName(symbol.Symbol!);
					break;
				case FuVar def:
					WriteTypeAndName(def);
					break;
				default:
					throw new NotImplementedException();
				}
				if (parent > FuPriority.Rel)
					WriteChar(')');
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected abstract void WriteStringLength(FuExpr expr);

		protected virtual void WriteArrayLength(FuExpr expr, FuPriority parent)
		{
			WritePostfix(expr, ".length");
		}

		protected static bool IsReferenceTo(FuExpr expr, FuId id) => expr is FuSymbolReference symbol && symbol.Symbol!.Id == id;

		protected static bool IsConsoleStream(FuExpr expr) => expr is FuSymbolReference symbol && (symbol.Symbol!.Id == FuId.ConsoleError || symbol.Symbol!.Id == FuId.ConsoleOut);

		protected bool WriteJavaMatchProperty(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.MatchStart:
				WritePostfix(expr.Left!, ".start()");
				return true;
			case FuId.MatchEnd:
				WritePostfix(expr.Left!, ".end()");
				return true;
			case FuId.MatchLength:
				if (parent > FuPriority.Add)
					WriteChar('(');
				WritePostfix(expr.Left!, ".end() - ");
				WritePostfix(expr.Left!, ".start()");
				if (parent > FuPriority.Add)
					WriteChar(')');
				return true;
			case FuId.MatchValue:
				WritePostfix(expr.Left!, ".group()");
				return true;
			default:
				return false;
			}
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			if (expr.Left == null)
				WriteLocalName(expr.Symbol!, parent);
			else if (expr.Symbol!.Id == FuId.StringLength)
				WriteStringLength(expr.Left!);
			else if (expr.Symbol!.Id == FuId.ArrayLength)
				WriteArrayLength(expr.Left!, parent);
			else {
				expr.Left!.Accept(this, FuPriority.Primary);
				WriteMemberOp(expr.Left!, expr);
				WriteName(expr.Symbol!);
			}
		}

		protected abstract void WriteCharAt(FuBinaryExpr expr);

		protected virtual void WriteNotPromoted(FuType type, FuExpr expr)
		{
			expr.Accept(this, FuPriority.Argument);
		}

		protected virtual void WriteEnumAsInt(FuExpr expr, FuPriority parent)
		{
			expr.Accept(this, parent);
		}

		protected void WriteEnumHasFlag(FuExpr obj, List<FuExpr> args, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			int i = args[0].IntValue();
			if ((i & (i - 1)) == 0 && i != 0) {
				WriteChar('(');
				WriteEnumAsInt(obj, FuPriority.And);
				Write(" & ");
				WriteEnumAsInt(args[0], FuPriority.And);
				Write(") != 0");
			}
			else {
				Write("(~");
				WriteEnumAsInt(obj, FuPriority.Primary);
				Write(" & ");
				WriteEnumAsInt(args[0], FuPriority.And);
				Write(") == 0");
			}
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected void WriteTryParseRadix(List<FuExpr> args)
		{
			Write(", ");
			if (args.Count == 2)
				args[1].Accept(this, FuPriority.Argument);
			else
				Write("10");
		}

		protected void WriteListAdd(FuExpr obj, string method, List<FuExpr> args)
		{
			obj.Accept(this, FuPriority.Primary);
			WriteChar('.');
			Write(method);
			WriteChar('(');
			FuType elementType = obj.Type!.AsClassType().GetElementType();
			if (args.Count == 0)
				WriteNewStorage(elementType);
			else
				WriteNotPromoted(elementType, args[0]);
			WriteChar(')');
		}

		protected void WriteListInsert(FuExpr obj, string method, List<FuExpr> args, string separator = ", ")
		{
			obj.Accept(this, FuPriority.Primary);
			WriteChar('.');
			Write(method);
			WriteChar('(');
			args[0].Accept(this, FuPriority.Argument);
			Write(separator);
			FuType elementType = obj.Type!.AsClassType().GetElementType();
			if (args.Count == 1)
				WriteNewStorage(elementType);
			else
				WriteNotPromoted(elementType, args[1]);
			WriteChar(')');
		}

		protected void WriteDictionaryAdd(FuExpr obj, List<FuExpr> args)
		{
			WriteIndexing(obj, args[0]);
			Write(" = ");
			WriteNewStorage(obj.Type!.AsClassType().GetValueType());
		}

		protected void WriteContains(FuExpr haystack, FuExpr needle, FuPriority parent)
		{
			if (parent > FuPriority.And)
				WriteChar('(');
			needle.Accept(this, FuPriority.Rel);
			Write(" in ");
			haystack.Accept(this, FuPriority.Primary);
			if (parent > FuPriority.And)
				WriteChar(')');
		}

		protected void WriteClampAsMinMax(List<FuExpr> args)
		{
			args[0].Accept(this, FuPriority.Argument);
			Write(", ");
			args[1].Accept(this, FuPriority.Argument);
			Write("), ");
			args[2].Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		protected void WriteRegexLiteral(string s)
		{
			WriteChar('/');
			bool escaped = false;
			foreach (int c in s) {
				switch (c) {
				case '\\':
					if (!escaped) {
						escaped = true;
						continue;
					}
					escaped = false;
					break;
				case '"':
				case '\'':
					escaped = false;
					break;
				case '/':
					escaped = true;
					break;
				default:
					break;
				}
				if (escaped) {
					WriteChar('\\');
					escaped = false;
				}
				WriteChar(c);
			}
			WriteChar('/');
		}

		protected RegexOptions GetRegexOptions(List<FuExpr> args)
		{
			FuExpr expr = args[^1];
			if (expr.Type is FuEnum) {
				if (expr.IsConst(false))
					return (RegexOptions) expr.IntValue();
				NotSupported(expr, "Non-constant RegexOptions");
			}
			return RegexOptions.None;
		}

		protected bool WriteRegexOptions(List<FuExpr> args, string prefix, string separator, string suffix, string i, string m, string s)
		{
			RegexOptions options = GetRegexOptions(args);
			if (options == RegexOptions.None)
				return false;
			Write(prefix);
			if (options.HasFlag(RegexOptions.IgnoreCase))
				Write(i);
			if (options.HasFlag(RegexOptions.Multiline)) {
				if (options.HasFlag(RegexOptions.IgnoreCase))
					Write(separator);
				Write(m);
			}
			if (options.HasFlag(RegexOptions.Singleline)) {
				if (options != RegexOptions.Singleline)
					Write(separator);
				Write(s);
			}
			Write(suffix);
			return true;
		}

		protected abstract void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent);

		internal override void VisitCallExpr(FuCallExpr expr, FuPriority parent)
		{
			FuMethod method = (FuMethod) expr.Method.Symbol!;
			WriteCallExpr(expr.Type!, expr.Method.Left, method, expr.Arguments, parent);
		}

		internal override void VisitSelectExpr(FuSelectExpr expr, FuPriority parent)
		{
			WriteCoercedSelect(expr.Type!, expr, parent);
		}

		protected void EnsureChildBlock()
		{
			if (this.AtChildStart) {
				this.AtLineStart = false;
				this.AtChildStart = false;
				WriteChar(' ');
				OpenBlock();
				this.InChildBlock = true;
			}
		}

		protected static bool HasTemporaries(FuExpr expr)
		{
			switch (expr) {
			case FuAggregateInitializer init:
				return init.Items.Exists(item => HasTemporaries(item));
			case FuLiteral:
			case FuLambdaExpr:
				return false;
			case FuInterpolatedString interp:
				return interp.Parts.Exists(part => HasTemporaries(part.Argument));
			case FuSymbolReference symbol:
				return symbol.Left != null && HasTemporaries(symbol.Left!);
			case FuUnaryExpr unary:
				return unary.Inner != null && (HasTemporaries(unary.Inner!) || unary.Inner is FuAggregateInitializer);
			case FuBinaryExpr binary:
				return HasTemporaries(binary.Left) || (binary.Op == FuToken.Is ? binary.Right is FuVar : HasTemporaries(binary.Right!));
			case FuSelectExpr select:
				return HasTemporaries(select.Cond) || HasTemporaries(select.OnTrue) || HasTemporaries(select.OnFalse);
			case FuCallExpr call:
				return HasTemporaries(call.Method) || call.Arguments.Exists(arg => HasTemporaries(arg));
			default:
				throw new NotImplementedException();
			}
		}

		protected abstract void StartTemporaryVar(FuType type);

		protected virtual void DefineObjectLiteralTemporary(FuUnaryExpr expr)
		{
			if (expr.Inner is FuAggregateInitializer init) {
				EnsureChildBlock();
				int id = this.CurrentTemporaries.IndexOf(expr.Type!);
				if (id < 0) {
					id = this.CurrentTemporaries.Count;
					StartTemporaryVar(expr.Type!);
					this.CurrentTemporaries.Add(expr);
				}
				else
					this.CurrentTemporaries[id] = expr;
				WriteTemporaryName(id);
				Write(" = ");
				FuDynamicPtrType dynamic = (FuDynamicPtrType) expr.Type!;
				WriteNew(dynamic, FuPriority.Argument);
				EndStatement();
				foreach (FuExpr item in init.Items) {
					WriteTemporaryName(id);
					WriteAggregateInitField(expr, item);
				}
			}
		}

		protected virtual void WriteTemporariesNotSubstring(FuExpr expr)
		{
			WriteTemporaries(expr);
		}

		protected virtual void WriteOwningTemporary(FuExpr expr)
		{
		}

		protected virtual void WriteArgTemporary(FuMethod method, FuVar param, FuExpr arg)
		{
		}

		protected void WriteTemporaries(FuExpr expr)
		{
			switch (expr) {
			case FuVar def:
				if (def.Value != null) {
					if (def.Value is FuUnaryExpr unary && unary.Inner is FuAggregateInitializer)
						WriteTemporaries(unary.Inner!);
					else
						WriteTemporaries(def.Value!);
				}
				break;
			case FuAggregateInitializer init:
				foreach (FuExpr item in init.Items) {
					FuBinaryExpr assign = (FuBinaryExpr) item;
					WriteTemporaries(assign.Right!);
				}
				break;
			case FuLiteral:
			case FuLambdaExpr:
				break;
			case FuInterpolatedString interp:
				foreach (FuInterpolatedPart part in interp.Parts)
					WriteTemporariesNotSubstring(part.Argument);
				break;
			case FuSymbolReference symbol:
				if (symbol.Left != null) {
					WriteTemporaries(symbol.Left!);
					WriteOwningTemporary(symbol.Left!);
				}
				break;
			case FuUnaryExpr unary:
				if (unary.Inner != null) {
					WriteTemporaries(unary.Inner!);
					DefineObjectLiteralTemporary(unary);
				}
				break;
			case FuBinaryExpr binary:
				WriteTemporariesNotSubstring(binary.Left);
				if (binary.Op == FuToken.Is)
					DefineIsVar(binary);
				else {
					WriteTemporaries(binary.Right!);
					if (binary.Op != FuToken.Assign)
						WriteOwningTemporary(binary.Right!);
				}
				break;
			case FuSelectExpr select:
				WriteTemporaries(select.Cond);
				WriteTemporaries(select.OnTrue);
				WriteTemporaries(select.OnFalse);
				break;
			case FuCallExpr call:
				WriteTemporaries(call.Method);
				FuMethod method = (FuMethod) call.Method.Symbol!;
				FuVar? param = method.FirstParameter();
				foreach (FuExpr arg in call.Arguments) {
					WriteTemporaries(arg);
					WriteArgTemporary(method, param!, arg);
					param = param!.NextVar();
				}
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected virtual void CleanupTemporary(int i, FuExpr temp)
		{
		}

		protected void CleanupTemporaries()
		{
			for (int i = this.CurrentTemporaries.Count; --i >= 0;) {
				FuExpr temp = this.CurrentTemporaries[i];
				if (!(temp is FuType)) {
					CleanupTemporary(i, temp);
					this.CurrentTemporaries[i] = temp.Type!;
				}
			}
		}

		internal override void VisitExpr(FuExpr statement)
		{
			WriteTemporaries(statement);
			statement.Accept(this, FuPriority.Statement);
			WriteCharLine(';');
			if (statement is FuVar def)
				WriteInitCode(def);
			CleanupTemporaries();
		}

		internal override void VisitConst(FuConst statement)
		{
		}

		protected abstract void WriteAssertCast(FuBinaryExpr expr);

		protected abstract void WriteAssert(FuAssert statement);

		internal override void VisitAssert(FuAssert statement)
		{
			if (statement.Cond is FuBinaryExpr binary && binary.Op == FuToken.Is && binary.Right is FuVar)
				WriteAssertCast(binary);
			else
				WriteAssert(statement);
		}

		protected void WriteFirstStatements(List<FuStatement> statements, int count)
		{
			for (int i = 0; i < count; i++)
				statements[i].AcceptStatement(this);
		}

		protected virtual void WriteStatements(List<FuStatement> statements)
		{
			WriteFirstStatements(statements, statements.Count);
		}

		protected virtual void CleanupBlock(FuBlock statement)
		{
		}

		protected void TrimTemporariesAndCloseBlock(int temporariesCount)
		{
			this.CurrentTemporaries.RemoveRange(temporariesCount, this.CurrentTemporaries.Count - temporariesCount);
			CloseBlock();
		}

		internal override void VisitBlock(FuBlock statement)
		{
			if (this.AtChildStart) {
				this.AtLineStart = false;
				this.AtChildStart = false;
				WriteChar(' ');
			}
			OpenBlock();
			int temporariesCount = this.CurrentTemporaries.Count;
			WriteStatements(statement.Statements);
			CleanupBlock(statement);
			TrimTemporariesAndCloseBlock(temporariesCount);
		}

		protected virtual void WriteChild(FuStatement statement)
		{
			bool wasInChildBlock = this.InChildBlock;
			this.AtLineStart = true;
			this.AtChildStart = true;
			this.InChildBlock = false;
			int temporariesCount = this.CurrentTemporaries.Count;
			statement.AcceptStatement(this);
			if (this.InChildBlock)
				TrimTemporariesAndCloseBlock(temporariesCount);
			else if (!(statement is FuBlock))
				this.Indent--;
			this.InChildBlock = wasInChildBlock;
		}

		protected virtual void StartBreakGoto()
		{
			Write("goto fuafterswitch");
		}

		internal override void VisitBreak(FuBreak statement)
		{
			if (statement.LoopOrSwitch is FuSwitch switchStatement) {
				int gotoId = this.SwitchesWithGoto.IndexOf(switchStatement);
				if (gotoId >= 0) {
					StartBreakGoto();
					VisitLiteralLong(gotoId, FuPriority.Primary);
					WriteCharLine(';');
					return;
				}
			}
			WriteLine("break;");
		}

		internal override void VisitContinue(FuContinue statement)
		{
			WriteLine("continue;");
		}

		internal override void VisitDoWhile(FuDoWhile statement)
		{
			Write("do");
			WriteChild(statement.Body);
			Write("while (");
			statement.Cond!.Accept(this, FuPriority.Argument);
			WriteLine(");");
		}

		internal override void VisitFor(FuFor statement)
		{
			if (statement.Cond != null)
				WriteTemporaries(statement.Cond!);
			Write("for (");
			if (statement.Init != null)
				statement.Init!.Accept(this, FuPriority.Statement);
			WriteChar(';');
			if (statement.Cond != null) {
				WriteChar(' ');
				statement.Cond!.Accept(this, FuPriority.Argument);
			}
			WriteChar(';');
			if (statement.Advance != null) {
				WriteChar(' ');
				statement.Advance!.Accept(this, FuPriority.Statement);
			}
			WriteChar(')');
			WriteChild(statement.Body);
		}

		protected void WriteTryParseFailure(FuCallExpr call, FuStatement? onFailure)
		{
			if (!(onFailure is FuReturn || onFailure is FuThrow)) {
				call.Method.Left!.Accept(this, FuPriority.Assign);
				Write(" = 0");
				EndStatement();
			}
			if (onFailure != null)
				FlattenBlock(onFailure!);
		}

		protected void EndTryParse(FuCallExpr call, FuStatement? onParsed, string statement, FuStatement? onFailure)
		{
			if (onParsed != null)
				FlattenBlock(onParsed!);
			CloseBlock();
			Write(statement);
			OpenBlock();
			WriteTryParseFailure(call, onFailure);
			CloseBlock();
		}

		protected virtual void WriteTryParseStatement(FuCallExpr call, FuStatement? onParsed, FuStatement? onFailure)
		{
			throw new NotImplementedException();
		}

		protected bool TryWriteTryParse(FuExpr expr, FuStatement? onParsed, FuStatement? onFailure)
		{
			if (expr is FuCallExpr call) {
				switch (call.Method.Symbol!.Id) {
				case FuId.IntTryParse:
				case FuId.NIntTryParse:
				case FuId.LongTryParse:
				case FuId.FloatTryParse:
				case FuId.DoubleTryParse:
					WriteTryParseStatement(call, onParsed, onFailure);
					return true;
				default:
					break;
				}
			}
			return false;
		}

		internal bool TryWriteIfTryParse(FuIf statement)
		{
			if (statement.Cond is FuPrefixExpr not && not.Op == FuToken.ExclamationMark)
				return TryWriteTryParse(not.Inner!, statement.OnFalse, statement.OnTrue);
			return TryWriteTryParse(statement.Cond, statement.OnTrue, statement.OnFalse);
		}

		protected virtual bool EmbedIfWhileIsVar(FuExpr expr, bool write) => false;

		void StartIfWhile(FuExpr expr)
		{
			EmbedIfWhileIsVar(expr, true);
			expr.Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		protected virtual void StartIf(FuExpr expr)
		{
			Write("if (");
			StartIfWhile(expr);
		}

		void WriteIf(FuIf statement)
		{
			StartIf(statement.Cond);
			WriteChild(statement.OnTrue);
			if (statement.OnFalse != null) {
				Write("else");
				if (statement.OnFalse is FuIf elseIf) {
					bool wasInChildBlock = this.InChildBlock;
					this.AtLineStart = true;
					this.AtChildStart = true;
					this.InChildBlock = false;
					if (!EmbedIfWhileIsVar(elseIf.Cond, false))
						WriteTemporaries(elseIf.Cond);
					if (this.InChildBlock) {
						WriteIf(elseIf);
						CloseBlock();
					}
					else {
						this.AtLineStart = false;
						this.AtChildStart = false;
						WriteChar(' ');
						WriteIf(elseIf);
					}
					this.InChildBlock = wasInChildBlock;
				}
				else
					WriteChild(statement.OnFalse!);
			}
		}

		internal override void VisitIf(FuIf statement)
		{
			if (!EmbedIfWhileIsVar(statement.Cond, false))
				WriteTemporaries(statement.Cond);
			WriteIf(statement);
		}

		internal override void VisitNative(FuNative statement)
		{
			Write(statement.Content);
		}

		internal override void VisitReturn(FuReturn statement)
		{
			if (statement.Value == null)
				WriteLine("return;");
			else {
				WriteTemporaries(statement.Value!);
				Write("return ");
				WriteStronglyCoerced(this.CurrentMethod!.Type!, statement.Value!);
				WriteCharLine(';');
				CleanupTemporaries();
			}
		}

		protected void DefineVar(FuExpr value)
		{
			if (value is FuVar def) {
				WriteVar(def);
				EndStatement();
			}
		}

		protected void WriteSwitchLabel(FuSwitch statement)
		{
			Write("fuswitch");
			VisitLiteralLong(this.SwitchesWithGoto.Count, FuPriority.Primary);
			this.SwitchesWithGoto.Add(statement);
			Write(": ");
		}

		protected virtual void WriteSwitchCaseTypeVar(FuExpr value)
		{
		}

		protected virtual void WriteSwitchValue(FuExpr expr)
		{
			expr.Accept(this, FuPriority.Argument);
		}

		protected virtual void WriteSwitchCaseValue(FuSwitch statement, FuExpr value)
		{
			if (value is FuBinaryExpr when1 && when1.Op == FuToken.When) {
				WriteSwitchCaseValue(statement, when1.Left);
				Write(" when ");
				when1.Right!.Accept(this, FuPriority.Argument);
			}
			else
				WriteCoercedLiteral(statement.Value.Type, value);
		}

		protected virtual void WriteSwitchCaseBody(List<FuStatement> statements)
		{
			WriteStatements(statements);
		}

		protected virtual void WriteSwitchCase(FuSwitch statement, FuCase kase)
		{
			foreach (FuExpr value in kase.Values) {
				Write("case ");
				WriteSwitchCaseValue(statement, value);
				WriteCharLine(':');
			}
			this.Indent++;
			WriteSwitchCaseBody(kase.Body);
			this.Indent--;
		}

		protected void StartSwitch(FuSwitch statement)
		{
			Write("switch (");
			WriteSwitchValue(statement.Value);
			WriteLine(") {");
			foreach (FuCase kase in statement.Cases)
				WriteSwitchCase(statement, kase);
		}

		protected virtual bool NeedsSwitchVar(FuExpr expr) => !expr.IsSimple();

		protected virtual void WriteSwitchVar(FuExpr expr)
		{
			StartTemporaryVar(expr.Type!);
			Write("fuSwitchValue = ");
			expr.Accept(this, FuPriority.Argument);
		}

		protected void WriteExprOrSwitchValue(bool switchVar, FuExpr expr, FuPriority parent)
		{
			if (switchVar)
				Write("fuSwitchValue");
			else
				expr.Accept(this, parent);
		}

		protected virtual void WriteSwitchCaseCond(bool switchVar, FuExpr switchValue, FuExpr value, FuPriority parent)
		{
			if (value is FuBinaryExpr when1 && when1.Op == FuToken.When) {
				if (parent > FuPriority.SelectCond)
					WriteChar('(');
				WriteSwitchCaseCond(switchVar, switchValue, when1.Left, FuPriority.CondAnd);
				Write(" && ");
				when1.Right!.Accept(this, FuPriority.CondAnd);
				if (parent > FuPriority.SelectCond)
					WriteChar(')');
			}
			else
				WriteEqual(switchVar ? null : switchValue, value, parent, false);
		}

		protected virtual void WriteIfCaseBody(List<FuStatement> body, bool doWhile, FuSwitch statement, FuCase? kase)
		{
			int length = FuSwitch.LengthWithoutTrailingBreak(body);
			if (doWhile && FuSwitch.HasEarlyBreak(body)) {
				this.Indent++;
				WriteNewLine();
				Write("do ");
				OpenBlock();
				WriteFirstStatements(body, length);
				CloseBlock();
				WriteLine("while (false);");
				this.Indent--;
			}
			else if (length != 1 || body[0] is FuIf || body[0] is FuSwitch) {
				WriteChar(' ');
				OpenBlock();
				WriteFirstStatements(body, length);
				CloseBlock();
			}
			else
				WriteChild(body[0]);
		}

		protected void WriteSwitchAsIfs(FuSwitch statement, bool doWhile)
		{
			bool switchVar = NeedsSwitchVar(statement.Value);
			if (switchVar) {
				OpenBlock();
				WriteSwitchVar(statement.Value);
				WriteCharLine(';');
			}
			foreach (FuCase kase in statement.Cases) {
				foreach (FuExpr value in kase.Values) {
					if (value is FuBinaryExpr when1 && when1.Op == FuToken.When) {
						DefineVar(when1.Left);
						WriteTemporaries(when1);
					}
					else
						WriteSwitchCaseTypeVar(value);
				}
			}
			string op = "if (";
			foreach (FuCase kase in statement.Cases) {
				FuPriority parent = kase.Values.Count == 1 ? FuPriority.Argument : FuPriority.CondOr;
				foreach (FuExpr value in kase.Values) {
					Write(op);
					WriteSwitchCaseCond(switchVar, statement.Value, value, parent);
					op = " || ";
				}
				WriteChar(')');
				WriteIfCaseBody(kase.Body, doWhile, statement, kase);
				op = "else if (";
			}
			if (statement.HasDefault()) {
				Write("else");
				WriteIfCaseBody(statement.DefaultBody, doWhile, statement, null);
			}
			if (switchVar)
				CloseBlock();
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			WriteTemporaries(statement.Value);
			StartSwitch(statement);
			if (statement.DefaultBody.Count > 0) {
				WriteLine("default:");
				this.Indent++;
				WriteSwitchCaseBody(statement.DefaultBody);
				this.Indent--;
			}
			WriteCharLine('}');
		}

		protected virtual void WriteException()
		{
			Write("Exception");
		}

		protected void WriteExceptionClass(FuSymbol klass)
		{
			if (klass.Name == "Exception")
				WriteException();
			else
				WriteName(klass);
		}

		protected virtual void WriteThrowMessage(FuExpr? expr)
		{
			if (expr != null)
				expr!.Accept(this, FuPriority.Argument);
		}

		protected void WriteThrowArgument(FuThrow statement)
		{
			WriteExceptionClass(statement.Class.Symbol!);
			WriteChar('(');
			WriteThrowMessage(statement.Message);
			WriteChar(')');
		}

		internal override void VisitThrow(FuThrow statement)
		{
			Write("throw new ");
			WriteThrowArgument(statement);
			WriteCharLine(';');
		}

		internal override void VisitWhile(FuWhile statement)
		{
			if (!EmbedIfWhileIsVar(statement.Cond!, false))
				WriteTemporaries(statement.Cond!);
			Write("while (");
			StartIfWhile(statement.Cond!);
			WriteChild(statement.Body);
		}

		protected void FlattenBlock(FuStatement statement)
		{
			if (statement is FuBlock block)
				WriteStatements(block.Statements);
			else
				statement.AcceptStatement(this);
		}

		protected virtual bool HasInitCode(FuNamedValue def) => GetAggregateInitializer(def) != null;

		protected virtual bool NeedsConstructor(FuClass klass)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuField field && HasInitCode(field))
					return true;
			}
			return klass.Constructor != null;
		}

		protected virtual void WriteInitField(FuField field)
		{
			WriteInitCode(field);
		}

		protected void WriteConstructorBody(FuClass klass)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuField field)
					WriteInitField(field);
			}
			if (klass.Constructor != null) {
				this.CurrentMethod = klass.Constructor;
				FuBlock block = (FuBlock) klass.Constructor!.Body!;
				WriteStatements(block.Statements);
				this.CurrentMethod = null;
			}
			this.SwitchesWithGoto.Clear();
			this.CurrentTemporaries.Clear();
		}

		protected virtual void WriteParameter(FuVar param)
		{
			WriteTypeAndName(param);
		}

		protected void WriteRemainingParameters(FuMethod method, bool first, bool defaultArguments)
		{
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				if (!first)
					Write(", ");
				first = false;
				WriteParameter(param!);
				if (defaultArguments)
					WriteVarInit(param!);
			}
			WriteChar(')');
		}

		protected void WriteParameters(FuMethod method, bool defaultArguments)
		{
			WriteChar('(');
			WriteRemainingParameters(method, true, defaultArguments);
		}

		protected virtual bool IsShortMethod(FuMethod method) => false;

		protected void WriteBody(FuMethod method)
		{
			if (method.CallType == FuCallType.Abstract)
				WriteCharLine(';');
			else {
				this.CurrentMethod = method;
				if (IsShortMethod(method)) {
					Write(" => ");
					FuReturn ret = (FuReturn) method.Body!;
					WriteCoerced(method.Type!, ret.Value!, FuPriority.Argument);
					WriteCharLine(';');
				}
				else {
					WriteNewLine();
					OpenBlock();
					FlattenBlock(method.Body!);
					CloseBlock();
				}
				this.CurrentMethod = null;
			}
		}

		protected void WritePublic(FuContainerType container)
		{
			if (container.IsPublic)
				Write("public ");
		}

		protected void WriteEnumValue(FuConst konst, bool withValue)
		{
			WriteDoc(konst.Documentation);
			WriteName(konst);
			if (withValue && !(konst.Value is FuImplicitEnumValue)) {
				Write(" = ");
				konst.Value!.Accept(this, FuPriority.Argument);
			}
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			if (previous != null)
				WriteCharLine(',');
			WriteEnumValue(konst, true);
		}

		protected abstract void WriteEnum(FuEnum enu);

		protected virtual void WriteRegexOptionsEnum(FuProgram program)
		{
			if (program.RegexOptionsEnum)
				WriteEnum(program.System.RegexOptionsEnum);
		}

		protected void StartClass(FuClass klass, string suffix, string extendsClause)
		{
			Write("class ");
			Write(klass.Name);
			Write(suffix);
			if (klass.HasBaseClass()) {
				Write(extendsClause);
				WriteExceptionClass(klass.Parent!);
			}
		}

		protected void OpenClass(FuClass klass, string suffix, string extendsClause)
		{
			StartClass(klass, suffix, extendsClause);
			WriteNewLine();
			OpenBlock();
		}

		protected abstract void WriteConst(FuConst konst);

		protected abstract void WriteField(FuField field);

		protected abstract void WriteMethod(FuMethod method);

		protected void WriteMembers(FuClass klass, bool constArrays)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				switch (symbol) {
				case FuConst konst:
					WriteConst(konst);
					break;
				case FuField field:
					WriteField(field);
					break;
				case FuMethod method:
					WriteMethod(method);
					this.SwitchesWithGoto.Clear();
					this.CurrentTemporaries.Clear();
					break;
				case FuNative nat:
					VisitNative(nat);
					break;
				default:
					throw new NotImplementedException();
				}
			}
			if (constArrays) {
				foreach (FuConst konst in klass.ConstArrays)
					WriteConst(konst);
			}
		}

		protected bool WriteBaseClass(FuClass klass, FuProgram program)
		{
			if (klass.Name == "Exception")
				return false;
			if (this.WrittenTypes.Contains(klass))
				return false;
			this.WrittenTypes.Add(klass);
			if (klass.Parent is FuClass baseClass)
				WriteClass(baseClass, program);
			return true;
		}

		protected abstract void WriteClass(FuClass klass, FuProgram program);

		protected void WriteTypes(FuProgram program)
		{
			WriteRegexOptionsEnum(program);
			for (FuSymbol? type = program.First; type != null; type = type!.Next) {
				switch (type) {
				case FuClass klass:
					WriteClass(klass, program);
					break;
				case FuEnum enu:
					WriteEnum(enu);
					break;
				default:
					throw new NotImplementedException();
				}
			}
		}

		public abstract void WriteProgram(FuProgram program, string outputFile, string namespace_);
	}

	public abstract class GenTyped : GenBase
	{

		protected abstract void WriteType(FuType type, bool promote);

		protected override void WriteCoercedLiteral(FuType? type, FuExpr expr)
		{
			expr.Accept(this, FuPriority.Argument);
			if (type != null && type!.Id == FuId.FloatType && expr is FuLiteralDouble)
				WriteChar('f');
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteType(value.Type!, true);
			WriteChar(' ');
			WriteName(value);
		}

		internal override void VisitAggregateInitializer(FuAggregateInitializer expr)
		{
			Write("{ ");
			WriteCoercedLiterals(expr.Type!.AsClassType().GetElementType(), expr.Items);
			Write(" }");
		}

		protected void WriteArrayStorageLength(FuExpr expr, FuPriority parent)
		{
			FuArrayStorageType array = (FuArrayStorageType) expr.Type!;
			VisitLiteralLong(array.Length, parent);
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			Write("new ");
			WriteType(elementType.GetBaseType(), false);
			WriteChar('[');
			lengthExpr.Accept(this, FuPriority.Argument);
			WriteChar(']');
			while (elementType.IsArray()) {
				WriteChar('[');
				if (elementType is FuArrayStorageType arrayStorage)
					arrayStorage.LengthExpr.Accept(this, FuPriority.Argument);
				WriteChar(']');
				elementType = elementType.AsClassType().GetElementType();
			}
		}

		protected int GetOneAscii(FuExpr expr) => expr is FuLiteralString literal ? literal.GetOneAscii() : -1;

		protected void WriteCharMethodCall(FuExpr obj, string method, FuExpr arg)
		{
			obj.Accept(this, FuPriority.Primary);
			WriteChar('.');
			Write(method);
			WriteChar('(');
			if (!(arg is FuLiteralChar))
				Write("(char) ");
			arg.Accept(this, FuPriority.Primary);
			WriteChar(')');
		}

		protected static bool IsNarrower(FuId left, FuId right)
		{
			switch (left) {
			case FuId.SByteRange:
				switch (right) {
				case FuId.ByteRange:
				case FuId.ShortRange:
				case FuId.UShortRange:
				case FuId.IntType:
				case FuId.NIntType:
				case FuId.LongType:
				case FuId.FloatIntType:
					return true;
				default:
					return false;
				}
			case FuId.ByteRange:
				switch (right) {
				case FuId.SByteRange:
				case FuId.ShortRange:
				case FuId.UShortRange:
				case FuId.IntType:
				case FuId.NIntType:
				case FuId.LongType:
				case FuId.FloatIntType:
					return true;
				default:
					return false;
				}
			case FuId.ShortRange:
				switch (right) {
				case FuId.UShortRange:
				case FuId.IntType:
				case FuId.NIntType:
				case FuId.LongType:
				case FuId.FloatIntType:
					return true;
				default:
					return false;
				}
			case FuId.UShortRange:
				switch (right) {
				case FuId.ShortRange:
				case FuId.IntType:
				case FuId.NIntType:
				case FuId.LongType:
				case FuId.FloatIntType:
					return true;
				default:
					return false;
				}
			case FuId.IntType:
				return right == FuId.LongType || right == FuId.FloatIntType;
			case FuId.LongType:
				return right == FuId.FloatIntType;
			default:
				return false;
			}
		}

		protected FuExpr GetStaticCastInner(FuType type, FuExpr expr)
		{
			if (expr is FuBinaryExpr binary && binary.Op == FuToken.And && binary.Right is FuLiteralLong rightMask && type is FuIntegerType) {
				long mask;
				switch (type.Id) {
				case FuId.SByteRange:
				case FuId.ByteRange:
					mask = 0xff;
					break;
				case FuId.ShortRange:
				case FuId.UShortRange:
					mask = 0xffff;
					break;
				case FuId.IntType:
					mask = 0xffffffff;
					break;
				default:
					return expr;
				}
				if ((rightMask.Value & mask) == mask)
					return binary.Left;
			}
			return expr;
		}

		protected void WriteStaticCastType(FuType type)
		{
			WriteChar('(');
			WriteType(type, false);
			Write(") ");
		}

		protected virtual void WriteStaticCast(FuType type, FuExpr expr)
		{
			WriteStaticCastType(type);
			GetStaticCastInner(type, expr).Accept(this, FuPriority.Primary);
		}

		protected override void WriteNotPromoted(FuType type, FuExpr expr)
		{
			if (type is FuIntegerType && IsNarrower(type.Id, GetTypeId(expr.Type!, true)))
				WriteStaticCast(type, expr);
			else
				WriteCoercedLiteral(type, expr);
		}

		protected virtual bool IsPromoted(FuExpr expr) => !(expr is FuBinaryExpr binary && (binary.Op == FuToken.LeftBracket || binary.HasSideEffect()));

		protected override void WriteAssignRight(FuBinaryExpr expr)
		{
			if (expr.Left.IsIndexing()) {
				if (expr.Right is FuLiteralLong) {
					WriteCoercedLiteral(expr.Left.Type, expr.Right!);
					return;
				}
				FuId leftTypeId = expr.Left.Type!.Id;
				FuId rightTypeId = GetTypeId(expr.Right!.Type!, IsPromoted(expr.Right!));
				if (leftTypeId == FuId.SByteRange && rightTypeId == FuId.SByteRange) {
					expr.Right!.Accept(this, FuPriority.Assign);
					return;
				}
				if (IsNarrower(leftTypeId, rightTypeId)) {
					WriteStaticCast(expr.Left.Type!, expr.Right!);
					return;
				}
			}
			base.WriteAssignRight(expr);
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			if (type is FuIntegerType && type.Id != FuId.LongType && expr.Type!.Id == FuId.LongType)
				WriteStaticCast(type, expr);
			else if (type.Id == FuId.FloatType && expr.Type!.Id == FuId.DoubleType) {
				if (expr is FuLiteralDouble literal) {
					VisitLiteralDouble(literal.Value);
					WriteChar('f');
				}
				else
					WriteStaticCast(type, expr);
			}
			else if (type is FuIntegerType && expr.Type!.Id == FuId.FloatIntType) {
				if (expr is FuCallExpr call && call.Method.Symbol!.Id == FuId.MathTruncate) {
					expr = call.Arguments[0];
					if (expr is FuLiteralDouble literal) {
						VisitLiteralLong((long) literal.Value, parent);
						return;
					}
				}
				WriteStaticCast(type, expr);
			}
			else
				base.WriteCoercedInternal(type, expr, parent);
		}

		protected override void WriteCharAt(FuBinaryExpr expr)
		{
			WriteIndexing(expr.Left, expr.Right!);
		}

		protected void WriteStringMethodArgs(FuMethod method, List<FuExpr> args)
		{
			int c = GetOneAscii(args[0]);
			if (c >= 0) {
				WriteChar('(');
				VisitLiteralChar(c);
				if (args.Count != 1) {
					Debug.Assert(args.Count == 2);
					Write(", ");
					args[1].Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
			}
			else
				WriteCoercedArgsInParentheses(method, args);
		}

		protected void WriteMathFloating(FuType type, FuMethod method, List<FuExpr> args)
		{
			WriteLowercase(method.Name);
			WriteChar('(');
			FuVar param = method.FirstParameter()!;
			bool first = true;
			foreach (FuExpr arg in args) {
				if (!first)
					Write(", ");
				first = false;
				if (type.Id == FuId.FloatType && arg.Type is FuIntegerType)
					WriteStaticCast(type, arg);
				else
					arg.Accept(this, FuPriority.Argument);
				param = param.NextVar()!;
			}
			WriteChar(')');
		}

		protected override void StartTemporaryVar(FuType type)
		{
			WriteType(type, true);
			WriteChar(' ');
		}

		protected override void WriteAssertCast(FuBinaryExpr expr)
		{
			FuVar def = (FuVar) expr.Right!;
			WriteTypeAndName(def);
			Write(" = ");
			WriteStaticCast(def.Type!, expr.Left);
			WriteCharLine(';');
		}

		protected void WriteExceptionConstructor(FuClass klass, string s)
		{
			Write("public ");
			Write(klass.Name);
			WriteLine(s);
		}
	}

	public abstract class GenCCppD : GenTyped
	{

		internal override void VisitLiteralLong(long i, FuPriority parent)
		{
			if (i == -2147483648) {
				if (NeedAddParentheses(parent))
					WriteChar('(');
				Write("-2147483647 - 1");
				if (NeedAddParentheses(parent))
					WriteChar(')');
			}
			else if (i == -9223372036854775808) {
				if (NeedAddParentheses(parent))
					WriteChar('(');
				Write("-9223372036854775807 - 1");
				if (NeedAddParentheses(parent))
					WriteChar(')');
			}
			else
				base.VisitLiteralLong(i, parent);
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			if ((type.Id == FuId.IntType || type is FuRangeType) && expr.Type!.Id == FuId.NIntType)
				WriteStaticCast(type, expr);
			else
				base.WriteCoercedInternal(type, expr, parent);
		}

		internal override void VisitConst(FuConst statement)
		{
			if (statement.Type is FuArrayStorageType)
				WriteConst(statement);
		}

		protected void WriteSwitchAsIfsWithGoto(FuSwitch statement)
		{
			if (statement.Cases.Exists(kase => FuSwitch.HasEarlyBreakAndContinue(kase.Body)) || FuSwitch.HasEarlyBreakAndContinue(statement.DefaultBody)) {
				int gotoId = this.SwitchesWithGoto.Count;
				this.SwitchesWithGoto.Add(statement);
				WriteSwitchAsIfs(statement, false);
				Write("fuafterswitch");
				VisitLiteralLong(gotoId, FuPriority.Primary);
				WriteLine(": ;");
			}
			else
				WriteSwitchAsIfs(statement, true);
		}
	}

	public abstract class GenCCpp : GenCCppD
	{

		protected bool HasJsonElement;

		protected override void WriteDocCode(string s)
		{
			if (s == "null")
				VisitLiteralNull();
			else
				WriteXmlDoc(s, true);
		}

		protected abstract void IncludeStdInt();

		protected abstract void IncludeStdDef();

		protected abstract void IncludeAssert();

		protected abstract void IncludeMath();

		void WriteCIncludes()
		{
			WriteIncludes("#include <", ">");
		}

		protected override int GetLiteralChars() => 127;

		protected virtual void WriteNumericType(FuId id)
		{
			switch (id) {
			case FuId.SByteRange:
				IncludeStdInt();
				Write("int8_t");
				break;
			case FuId.ByteRange:
				IncludeStdInt();
				Write("uint8_t");
				break;
			case FuId.ShortRange:
				IncludeStdInt();
				Write("int16_t");
				break;
			case FuId.UShortRange:
				IncludeStdInt();
				Write("uint16_t");
				break;
			case FuId.IntType:
				Write("int");
				break;
			case FuId.NIntType:
				IncludeStdDef();
				Write("ptrdiff_t");
				break;
			case FuId.LongType:
				IncludeStdInt();
				Write("int64_t");
				break;
			case FuId.FloatType:
				Write("float");
				break;
			case FuId.DoubleType:
				Write("double");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteArrayLength(FuExpr expr, FuPriority parent)
		{
			if (parent > FuPriority.Add)
				WriteChar('(');
			Write("argc - 1");
			if (parent > FuPriority.Add)
				WriteChar(')');
		}

		protected void WriteArgsIndexing(FuExpr index)
		{
			Write("argv[");
			if (index is FuLiteralLong literal)
				VisitLiteralLong(1 + literal.Value, FuPriority.Argument);
			else {
				Write("1 + ");
				index.Accept(this, FuPriority.Add);
			}
			WriteChar(']');
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.MathNaN:
				IncludeMath();
				Write("NAN");
				break;
			case FuId.MathNegativeInfinity:
				IncludeMath();
				Write("-INFINITY");
				break;
			case FuId.MathPositiveInfinity:
				IncludeMath();
				Write("INFINITY");
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		protected static FuExpr? IsStringEmpty(FuBinaryExpr expr)
		{
			if (expr.Left is FuSymbolReference symbol && symbol.Symbol!.Id == FuId.StringLength && expr.Right!.IsLiteralZero())
				return symbol.Left;
			return null;
		}

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if (left != null && left!.Type is FuClassType leftClass && right.Type is FuClassType rightClass && leftClass.Class.Id != FuId.StringClass) {
				FuType coercedType;
				if (leftClass.IsAssignableFrom(rightClass))
					coercedType = left!.Type!;
				else if (rightClass.IsAssignableFrom(leftClass))
					coercedType = right.Type!;
				else
					coercedType = new FuClassType { Class = leftClass.Class.GetLowestCommonAncestor(rightClass.Class)!, Nullable = true, TypeArg0 = leftClass.TypeArg0, TypeArg1 = leftClass.TypeArg1 };
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteCoerced(coercedType, left!, FuPriority.Equality);
				Write(GetEqOp(not));
				WriteCoerced(coercedType, right, FuPriority.Equality);
				if (parent > FuPriority.Equality)
					WriteChar(')');
			}
			else
				base.WriteEqual(left, right, parent, not);
		}

		protected abstract void WriteArrayPtr(FuExpr expr, FuPriority parent);

		protected void WriteArrayPtrAdd(FuExpr array, FuExpr index)
		{
			if (index.IsLiteralZero())
				WriteArrayPtr(array, FuPriority.Argument);
			else {
				WriteArrayPtr(array, FuPriority.Add);
				Write(" + ");
				index.Accept(this, FuPriority.Mul);
			}
		}

		protected static FuCallExpr? IsStringSubstring(FuExpr expr)
		{
			if (expr is FuCallExpr call) {
				FuId id = call.Method.Symbol!.Id;
				if ((id == FuId.StringSubstring && call.Arguments.Count == 2) || id == FuId.UTF8GetString)
					return call;
			}
			return null;
		}

		protected static bool IsUTF8GetString(FuCallExpr call) => call.Method.Symbol!.Id == FuId.UTF8GetString;

		protected static FuExpr? IsTrimSubstring(FuBinaryExpr expr)
		{
			FuCallExpr? call = IsStringSubstring(expr.Right!);
			if (call != null && !IsUTF8GetString(call!) && expr.Left is FuSymbolReference leftSymbol && call!.Method.Left!.IsReferenceTo(leftSymbol.Symbol!) && call!.Arguments[0].IsLiteralZero())
				return call!.Arguments[1];
			return null;
		}

		protected void WriteStringLiteralWithNewLine(string s)
		{
			WriteChar('"');
			Write(s);
			Write("\\n\"");
		}

		protected virtual void WriteUnreachable(FuAssert statement)
		{
			Write("abort();");
			if (statement.Message != null) {
				Write(" // ");
				statement.Message!.Accept(this, FuPriority.Argument);
			}
			WriteNewLine();
		}

		protected override void WriteAssert(FuAssert statement)
		{
			if (statement.CompletesNormally()) {
				WriteTemporaries(statement.Cond);
				IncludeAssert();
				Write("assert(");
				if (statement.Message == null)
					statement.Cond.Accept(this, FuPriority.Argument);
				else {
					statement.Cond.Accept(this, FuPriority.CondAnd);
					Write(" && ");
					statement.Message!.Accept(this, FuPriority.Argument);
				}
				WriteLine(");");
			}
			else
				WriteUnreachable(statement);
		}

		internal override void VisitReturn(FuReturn statement)
		{
			if (statement.Value == null && this.CurrentMethod!.Id == FuId.Main)
				WriteLine("return 0;");
			else
				base.VisitReturn(statement);
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			if (statement.Value.Type is FuStringType || statement.HasWhen())
				WriteSwitchAsIfsWithGoto(statement);
			else
				base.VisitSwitch(statement);
		}

		protected void WriteMethods(FuClass klass)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMethod method) {
					WriteMethod(method);
					this.CurrentTemporaries.Clear();
				}
			}
		}

		protected abstract void WriteClassInternal(FuClass klass);

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			if (!WriteBaseClass(klass, program))
				return;
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuField field && field.Type!.GetBaseType() is FuStorageType storage && storage.Class.Id == FuId.None)
					WriteClass(storage.Class, program);
			}
			WriteClassInternal(klass);
		}

		static string ChangeExtension(string path, string ext)
		{
			int extIndex = path.Length;
			for (int i = extIndex; --i >= 0 && path[i] != '/' && path[i] != '\\';) {
				if (path[i] == '.') {
					extIndex = i;
					break;
				}
			}
			return path.Substring(0, extIndex) + ext;
		}

		protected void CreateHeaderFile(string outputFile, string headerExt)
		{
			CreateFile(null, ChangeExtension(outputFile, headerExt));
			WriteLine("#pragma once");
			WriteCIncludes();
		}

		static string GetFilenameWithoutExtension(string path)
		{
			int pathLength = path.Length;
			int extIndex = pathLength;
			int i = pathLength;
			while (--i >= 0 && path[i] != '/' && path[i] != '\\') {
				if (path[i] == '.' && extIndex == pathLength)
					extIndex = i;
			}
			i++;
			return path.Substring(i, extIndex - i);
		}

		protected void CreateImplementationFile(FuProgram program, string outputFile, string headerExt)
		{
			CreateFile(null, outputFile);
			WriteTopLevelNatives(program);
			WriteCIncludes();
			Write("#include \"");
			Write(GetFilenameWithoutExtension(outputFile));
			Write(headerExt);
			WriteCharLine('"');
		}
	}

	public class GenC : GenCCpp
	{

		protected string Namespace = null!;

		readonly SortedSet<FuId> IntFunctions = new SortedSet<FuId>();

		readonly SortedSet<FuId> NIntFunctions = new SortedSet<FuId>();

		readonly SortedSet<FuId> LongFunctions = new SortedSet<FuId>();

		bool FloatTryParse;

		bool DoubleTryParse;

		bool StringAssign;

		bool StringSubstring;

		bool StringAppend;

		bool StringIndexOf;

		bool StringLastIndexOf;

		bool StringEndsWith;

		bool StringReplace;

		bool StringFormat;

		bool TextWriterWriteCodePoint;

		bool ConsoleReadLine;

		bool MatchFind;

		bool MatchPos;

		bool PtrConstruct;

		bool SharedMake;

		bool SharedAddRef;

		bool SharedRelease;

		bool SharedAssign;

		readonly SortedSet<FuId> ListFrees = new SortedSet<FuId>();

		bool TreeCompareInteger;

		bool TreeCompareString;

		readonly SortedSet<FuId> Compares = new SortedSet<FuId>();

		readonly SortedSet<FuId> Contains = new SortedSet<FuId>();

		bool DateTimeOffsetUtcNowToUnixTimeMilliseconds;

		readonly List<FuVar> VarsToDestruct = new List<FuVar>();

		bool ConditionVarInScope;

		protected FuClass CurrentClass = null!;

		protected override string GetTargetName() => "C";

		protected override void WriteSelfDoc(FuMethod method)
		{
			if (method.CallType == FuCallType.Static)
				return;
			Write(" * @param self This <code>");
			WriteName(method.Parent!);
			WriteLine("</code>.");
		}

		protected override void WriteReturnDoc(FuMethod method)
		{
			if (method.Throws.Count == 0)
				return;
			Write(" * @return <code>");
			WriteThrowReturnValue(method, false);
			WriteLine("</code> on error.");
		}

		protected override void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
		}

		protected override void IncludeStdInt()
		{
			Include("stdint.h");
		}

		protected override void IncludeStdDef()
		{
			Include("stddef.h");
		}

		protected override void IncludeAssert()
		{
			Include("assert.h");
		}

		protected override void IncludeMath()
		{
			Include("math.h");
		}

		protected virtual void IncludeStdBool()
		{
			Include("stdbool.h");
		}

		internal override void VisitLiteralNull()
		{
			Write("NULL");
		}

		protected virtual void WritePrintfLongPrefix()
		{
			Write("ll");
		}

		void WritePrintfIntPrefix(FuId type)
		{
			if (type == FuId.LongType)
				WritePrintfLongPrefix();
			else if (type == FuId.NIntType)
				WriteChar('t');
		}

		protected override void WritePrintfWidth(FuInterpolatedPart part)
		{
			base.WritePrintfWidth(part);
			if (IsStringSubstring(part.Argument) != null) {
				Debug.Assert(part.Precision < 0);
				Write(".*");
			}
			if (part.Format == 'U' || part.Format == 'u')
				WriteChar('l');
			else
				WritePrintfIntPrefix(part.Argument.Type!.Id);
		}

		protected virtual void WriteInterpolatedStringArgBase(FuExpr expr)
		{
			if (expr.Type!.Id == FuId.LongType) {
				Write("(long long) ");
				expr.Accept(this, FuPriority.Primary);
			}
			else
				expr.Accept(this, FuPriority.Argument);
		}

		void WriteStringPtrAdd(FuCallExpr call, bool cast)
		{
			if (IsUTF8GetString(call)) {
				if (cast)
					Write("(const char *) ");
				WriteArrayPtrAdd(call.Arguments[0], call.Arguments[1]);
			}
			else
				WriteArrayPtrAdd(call.Method.Left!, call.Arguments[0]);
		}

		static bool IsDictionaryClassStgIndexing(FuExpr expr)
		{
			return expr is FuBinaryExpr indexing && indexing.Op == FuToken.LeftBracket && indexing.Left.Type is FuClassType dict && dict.Class.TypeParameterCount == 2 && dict.GetValueType() is FuStorageType;
		}

		protected override void StartTemporaryVar(FuType type)
		{
			StartDefinition(type, true, true);
		}

		void WriteUpcast(FuClass resultClass, FuSymbol klass)
		{
			for (; klass != resultClass; klass = klass.Parent!)
				Write(".base");
		}

		void WriteClassPtr(FuClass resultClass, FuExpr expr, FuPriority parent)
		{
			switch (expr.Type) {
			case FuStorageType storage when storage.Class.Id == FuId.None && !IsDictionaryClassStgIndexing(expr):
				WriteChar('&');
				expr.Accept(this, FuPriority.Primary);
				WriteUpcast(resultClass, storage.Class);
				break;
			case FuClassType ptr when ptr.Class != resultClass:
				WriteChar('&');
				WritePostfix(expr, "->base");
				WriteUpcast(resultClass, ptr.Class.Parent!);
				break;
			default:
				expr.Accept(this, parent);
				break;
			}
		}

		protected override void WriteInterpolatedStringArg(FuInterpolatedPart part)
		{
			FuExpr expr = part.Argument;
			FuCallExpr? call = IsStringSubstring(expr);
			if (call != null) {
				GetStringSubstringLength(call!).Accept(this, FuPriority.Argument);
				Write(", ");
				WriteStringPtrAdd(call!, true);
			}
			else if (expr.Type is FuClassType klass && klass.Class.Id != FuId.StringClass) {
				Write(this.Namespace);
				Write(klass.Class.Name);
				Write("_ToString(");
				WriteClassPtr(klass.Class, expr, FuPriority.Argument);
				WriteChar(')');
			}
			else
				WriteInterpolatedStringArgBase(expr);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			if (TryWriteTemporary(expr))
				return;
			Include("stdarg.h");
			Include("stdio.h");
			this.StringFormat = true;
			Write("FuString_Format(");
			WritePrintf(expr, false);
		}

		protected virtual void WriteCamelCaseNotKeyword(string name)
		{
			switch (name) {
			case "this":
				Write("self");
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
				WriteCamelCase(name);
				WriteChar('_');
				break;
			default:
				WriteCamelCase(name);
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType:
				Write(this.Namespace);
				Write(symbol.Name);
				break;
			case FuMethod:
				Write(this.Namespace);
				Write(symbol.Parent!.Name);
				WriteChar('_');
				Write(symbol.Name);
				break;
			case FuConst:
				if (symbol.Parent is FuContainerType) {
					Write(this.Namespace);
					Write(symbol.Parent!.Name);
					WriteChar('_');
				}
				WriteUppercaseWithUnderscores(symbol.Name);
				break;
			default:
				WriteCamelCaseNotKeyword(symbol.Name);
				break;
			}
		}

		void WriteForeachArrayIndexing(FuForeach forEach, FuSymbol symbol)
		{
			if (forEach.Collection.Type!.Id == FuId.MainArgsType)
				Write("argv");
			else
				forEach.Collection.Accept(this, FuPriority.Primary);
			WriteChar('[');
			WriteCamelCaseNotKeyword(symbol.Name);
			WriteChar(']');
		}

		void WriteSelfForField(FuSymbol fieldClass)
		{
			Debug.Assert(fieldClass is FuClass);
			Write("self->");
			for (FuSymbol klass = this.CurrentClass; klass != fieldClass; klass = klass.Parent!)
				Write("base.");
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol.Parent is FuForeach forEach) {
				FuClassType klass = (FuClassType) forEach.Collection.Type!;
				switch (klass.Class.Id) {
				case FuId.StringClass:
				case FuId.ListClass when !(klass.GetElementType() is FuStorageType) || (klass.GetElementType() is FuClassType elementClass && elementClass.Class.Id == FuId.ListClass):
					if (parent == FuPriority.Primary)
						WriteChar('(');
					WriteChar('*');
					WriteCamelCaseNotKeyword(symbol.Name);
					if (parent == FuPriority.Primary)
						WriteChar(')');
					return;
				case FuId.ArrayStorageClass:
					if (klass.GetElementType() is FuStorageType) {
						if (parent > FuPriority.Add)
							WriteChar('(');
						forEach.Collection.Accept(this, FuPriority.Add);
						Write(" + ");
						WriteCamelCaseNotKeyword(symbol.Name);
						if (parent > FuPriority.Add)
							WriteChar(')');
					}
					else
						WriteForeachArrayIndexing(forEach, symbol);
					return;
				default:
					break;
				}
			}
			if (symbol is FuField)
				WriteSelfForField(symbol.Parent!);
			WriteName(symbol);
		}

		void WriteMatchProperty(FuSymbolReference expr, int which)
		{
			this.MatchPos = true;
			Write("FuMatch_GetPos(");
			expr.Left!.Accept(this, FuPriority.Argument);
			Write(", ");
			VisitLiteralLong(which, FuPriority.Argument);
			WriteChar(')');
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.StringLength:
				WriteStringLength(expr.Left!);
				break;
			case FuId.ConsoleError:
				Include("stdio.h");
				Write("stderr");
				break;
			case FuId.ConsoleOut:
				Include("stdio.h");
				Write("stdout");
				break;
			case FuId.ListCount:
			case FuId.StackCount:
				WritePostfix(expr.Left!, "->len");
				break;
			case FuId.QueueCount:
				expr.Left!.Accept(this, FuPriority.Primary);
				if (expr.Left!.Type is FuStorageType)
					WriteChar('.');
				else
					Write("->");
				Write("length");
				break;
			case FuId.HashSetCount:
			case FuId.DictionaryCount:
				WriteCall("g_hash_table_size", expr.Left!);
				break;
			case FuId.SortedSetCount:
			case FuId.SortedDictionaryCount:
				WriteCall("g_tree_nnodes", expr.Left!);
				break;
			case FuId.MatchStart:
				WriteMatchProperty(expr, 0);
				break;
			case FuId.MatchEnd:
				WriteMatchProperty(expr, 1);
				break;
			case FuId.MatchLength:
				WriteMatchProperty(expr, 2);
				break;
			case FuId.MatchValue:
				if (!TryWriteTemporary(expr)) {
					Write("g_match_info_fetch(");
					expr.Left!.Accept(this, FuPriority.Argument);
					Write(", 0)");
				}
				break;
			default:
				if (expr.Symbol!.Type!.Id == FuId.MainArgsType)
					Write("(const char *const *) (argv + 1)");
				else if (expr.Left == null || expr.Symbol is FuConst)
					WriteLocalName(expr.Symbol!, parent);
				else if (IsDictionaryClassStgIndexing(expr.Left!)) {
					WritePostfix(expr.Left!, "->");
					WriteName(expr.Symbol!);
				}
				else if (expr.Left is FuSymbolReference symbol && symbol.Symbol!.Parent is FuForeach forEach && forEach.Collection.Type is FuArrayStorageType array) {
					WriteForeachArrayIndexing(forEach, symbol.Symbol!);
					WriteMemberAccess(array.GetElementType(), expr.Symbol!.Parent!);
					WriteName(expr.Symbol!);
				}
				else
					base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		void WriteGlib(string s)
		{
			Include("glib.h");
			Write(s);
		}

		protected virtual void WriteStringPtrType()
		{
			Write("const char *");
		}

		protected virtual void WriteClassType(FuClassType klass, bool space)
		{
			switch (klass.Class.Id) {
			case FuId.None:
			case FuId.JsonElementClass:
				if (!(klass is FuReadWriteClassType))
					Write("const ");
				WriteName(klass.Class);
				if (!(klass is FuStorageType))
					Write(" *");
				else if (space)
					WriteChar(' ');
				break;
			case FuId.StringClass:
				if (klass.Id == FuId.StringStorageType)
					Write("char *");
				else
					WriteStringPtrType();
				break;
			case FuId.ListClass:
			case FuId.StackClass:
				WriteGlib("GArray *");
				break;
			case FuId.QueueClass:
				WriteGlib("GQueue ");
				if (!(klass is FuStorageType))
					WriteChar('*');
				break;
			case FuId.HashSetClass:
			case FuId.DictionaryClass:
				WriteGlib("GHashTable *");
				break;
			case FuId.SortedSetClass:
			case FuId.SortedDictionaryClass:
				WriteGlib("GTree *");
				break;
			case FuId.TextWriterClass:
				Include("stdio.h");
				Write("FILE *");
				break;
			case FuId.StringWriterClass:
				WriteGlib("GString *");
				break;
			case FuId.RegexClass:
				if (!(klass is FuReadWriteClassType))
					Write("const ");
				WriteGlib("GRegex *");
				break;
			case FuId.MatchClass:
				if (!(klass is FuReadWriteClassType))
					Write("const ");
				WriteGlib("GMatchInfo *");
				break;
			case FuId.LockClass:
				NotYet(klass, "Lock");
				Include("threads.h");
				Write("mtx_t ");
				break;
			default:
				NotSupported(klass, klass.Class.Name);
				break;
			}
		}

		void WriteArrayPrefix(FuType type)
		{
			if (type is FuClassType array && array.IsArray()) {
				WriteArrayPrefix(array.GetElementType());
				if (!(type is FuArrayStorageType)) {
					if (array.GetElementType() is FuArrayStorageType)
						WriteChar('(');
					if (!(type is FuReadWriteClassType))
						Write("const ");
					WriteChar('*');
				}
			}
		}

		void StartDefinition(FuType type, bool promote, bool space)
		{
			FuType baseType = type.GetBaseType();
			switch (baseType) {
			case FuIntegerType:
				WriteNumericType(GetTypeId(baseType, promote && type == baseType));
				if (space)
					WriteChar(' ');
				break;
			case FuEnum:
				if (baseType.Id == FuId.BoolType) {
					IncludeStdBool();
					Write("bool");
				}
				else
					WriteName(baseType);
				if (space)
					WriteChar(' ');
				break;
			case FuClassType klass:
				WriteClassType(klass, space);
				break;
			default:
				Write(baseType.Name);
				if (space)
					WriteChar(' ');
				break;
			}
			WriteArrayPrefix(type);
		}

		void EndDefinition(FuType type)
		{
			while (type.IsArray()) {
				FuType elementType = type.AsClassType().GetElementType();
				if (type is FuArrayStorageType arrayStorage) {
					WriteChar('[');
					VisitLiteralLong(arrayStorage.Length, FuPriority.Argument);
					WriteChar(']');
				}
				else if (elementType is FuArrayStorageType)
					WriteChar(')');
				type = elementType;
			}
		}

		void WriteReturnType(FuMethod method)
		{
			if (method.Type!.Id == FuId.VoidType && method.Throws.Count > 0) {
				IncludeStdBool();
				Write("bool ");
			}
			else
				StartDefinition(method.Type!, true, true);
		}

		protected override void WriteType(FuType type, bool promote)
		{
			StartDefinition(type, promote, type is FuClassType arrayPtr && arrayPtr.Class.Id == FuId.ArrayPtrClass);
			EndDefinition(type);
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			StartDefinition(value.Type!, true, true);
			WriteName(value);
			EndDefinition(value.Type!);
		}

		void WriteDynamicArrayCast(FuType elementType)
		{
			WriteChar('(');
			StartDefinition(elementType, false, true);
			Write(elementType.IsArray() ? "(*)" : "*");
			EndDefinition(elementType);
			Write(") ");
		}

		void WriteXstructorPtr(bool need, FuClass klass, string name)
		{
			if (need) {
				Write("(FuMethodPtr) ");
				WriteName(klass);
				WriteChar('_');
				Write(name);
			}
			else
				Write("NULL");
		}

		static bool IsHeapAllocated(FuType type) => type.Id == FuId.StringStorageType || type is FuDynamicPtrType || (type is FuStorageType storage && storage.Class.Id == FuId.MatchClass);

		static bool NeedToDestructType(FuType type)
		{
			if (IsHeapAllocated(type))
				return true;
			if (type is FuStorageType storage) {
				switch (storage.Class.Id) {
				case FuId.ListClass:
				case FuId.QueueClass:
				case FuId.StackClass:
				case FuId.HashSetClass:
				case FuId.SortedSetClass:
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.StringWriterClass:
				case FuId.MatchClass:
				case FuId.LockClass:
					return true;
				default:
					return NeedsDestructor(storage.Class);
				}
			}
			return false;
		}

		static bool NeedToDestruct(FuSymbol symbol)
		{
			FuType type = symbol.Type!;
			while (type is FuArrayStorageType array)
				type = array.GetElementType();
			return NeedToDestructType(type);
		}

		static bool NeedsDestructor(FuClass klass)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuField field && NeedToDestruct(field))
					return true;
			}
			return klass.Parent is FuClass baseClass && NeedsDestructor(baseClass);
		}

		void WriteXstructorPtrs(FuClass klass)
		{
			WriteXstructorPtr(NeedsConstructor(klass), klass, "Construct");
			Write(", ");
			WriteXstructorPtr(NeedsDestructor(klass), klass, "Destruct");
		}

		void WriteListFreeName(FuId id)
		{
			Write("FuList_Free");
			switch (id) {
			case FuId.None:
				Write("Shared");
				break;
			case FuId.StringClass:
				Write("String");
				break;
			case FuId.ListClass:
				Write("List");
				break;
			case FuId.QueueClass:
				Write("Queue");
				break;
			case FuId.DictionaryClass:
				Write("HashTable");
				break;
			case FuId.SortedDictionaryClass:
				Write("Tree");
				break;
			case FuId.RegexClass:
				Write("Regex");
				break;
			case FuId.MatchClass:
				Write("Match");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void AddListFree(FuId id)
		{
			this.ListFrees.Add(id);
			WriteListFreeName(id);
		}

		void WriteListFree(FuClassType elementType)
		{
			switch (elementType.Class.Id) {
			case FuId.None:
			case FuId.ArrayPtrClass:
			case FuId.JsonElementClass:
				if (elementType is FuDynamicPtrType) {
					this.SharedRelease = true;
					AddListFree(FuId.None);
				}
				else {
					Write("(GDestroyNotify) ");
					WriteName(elementType.Class);
					Write("_Destruct");
				}
				break;
			case FuId.StringClass:
				AddListFree(FuId.StringClass);
				break;
			case FuId.ListClass:
			case FuId.StackClass:
				AddListFree(FuId.ListClass);
				break;
			case FuId.QueueClass:
				AddListFree(FuId.QueueClass);
				break;
			case FuId.HashSetClass:
			case FuId.DictionaryClass:
				AddListFree(FuId.DictionaryClass);
				break;
			case FuId.SortedSetClass:
			case FuId.SortedDictionaryClass:
				AddListFree(FuId.SortedDictionaryClass);
				break;
			case FuId.StringWriterClass:
				AddListFree(FuId.StringWriterClass);
				break;
			case FuId.RegexClass:
				AddListFree(FuId.RegexClass);
				break;
			case FuId.MatchClass:
				AddListFree(FuId.MatchClass);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			this.SharedMake = true;
			if (parent > FuPriority.Mul)
				WriteChar('(');
			WriteDynamicArrayCast(elementType);
			Write("FuShared_Make(");
			lengthExpr.Accept(this, FuPriority.Argument);
			Write(", sizeof(");
			WriteType(elementType, false);
			Write("), ");
			switch (elementType) {
			case FuStringStorageType:
				this.PtrConstruct = true;
				Write("(FuMethodPtr) FuPtr_Construct, ");
				AddListFree(FuId.StringClass);
				break;
			case FuStorageType storage:
				WriteXstructorPtrs(storage.Class);
				break;
			case FuDynamicPtrType dynamic:
				this.PtrConstruct = true;
				Write("(FuMethodPtr) FuPtr_Construct, ");
				WriteListFree(dynamic);
				break;
			default:
				Write("NULL, NULL");
				break;
			}
			WriteChar(')');
			if (parent > FuPriority.Mul)
				WriteChar(')');
		}

		static FuExpr GetStringSubstringLength(FuCallExpr call) => call.Arguments[IsUTF8GetString(call) ? 2 : 1];

		void WriteStringStorageValue(FuExpr expr)
		{
			if (expr.IsNewString(false))
				expr.Accept(this, FuPriority.Argument);
			else {
				Include("string.h");
				WriteCall("strdup", expr);
			}
		}

		protected override void WriteArrayStorageInit(FuArrayStorageType array, FuExpr? value)
		{
			switch (value) {
			case null:
				if (IsHeapAllocated(array.GetStorageType()))
					Write(" = { NULL }");
				break;
			case FuLiteral literal when literal.IsDefaultValue():
				Write(" = { ");
				literal.Accept(this, FuPriority.Argument);
				Write(" }");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		static bool IsUnique(FuDynamicPtrType dynamic) => dynamic.Unique && dynamic.Class.Id == FuId.ArrayPtrClass && !HasDictionaryDestroy(dynamic.GetElementType());

		bool WriteDestructMethodName(FuClassType klass)
		{
			switch (klass.Class.Id) {
			case FuId.None:
			case FuId.ArrayPtrClass:
			case FuId.JsonElementClass:
				if (klass is FuDynamicPtrType dynamic) {
					if (IsUnique(dynamic))
						Write("free");
					else {
						this.SharedRelease = true;
						Write("FuShared_Release");
					}
					return false;
				}
				WriteName(klass.Class);
				Write("_Destruct");
				return true;
			case FuId.StringClass:
				Write("free");
				return false;
			case FuId.ListClass:
			case FuId.StackClass:
				Write("g_array_unref");
				return false;
			case FuId.QueueClass:
				Write(HasDictionaryDestroy(klass.GetElementType()) ? "g_queue_clear_full" : "g_queue_clear");
				return true;
			case FuId.HashSetClass:
			case FuId.DictionaryClass:
				Write("g_hash_table_unref");
				return false;
			case FuId.SortedSetClass:
			case FuId.SortedDictionaryClass:
				Write("g_tree_unref");
				return false;
			case FuId.StringWriterClass:
				Write("g_string_free");
				return false;
			case FuId.RegexClass:
				Write("g_regex_unref");
				return false;
			case FuId.MatchClass:
				Write("g_match_info_unref");
				return false;
			case FuId.LockClass:
				Write("mtx_destroy");
				return true;
			default:
				throw new NotImplementedException();
			}
		}

		void StartDestructCall(FuClassType klass)
		{
			bool addressOf = WriteDestructMethodName(klass);
			WriteChar('(');
			if (addressOf)
				WriteChar('&');
		}

		static bool HasDictionaryDestroy(FuType? type) => type is FuOwningType || type is FuStringStorageType;

		void WriteDictionaryDestroy(FuType? type)
		{
			switch (type) {
			case null:
				Write("NULL");
				break;
			case FuStringStorageType:
			case FuArrayStorageType:
				Write("free");
				break;
			case FuOwningType owning:
				if (owning.Class.Id != FuId.None && owning.Class.Id != FuId.JsonElementClass)
					Write("(GDestroyNotify) ");
				else if (type is FuStorageType) {
					if (NeedsDestructor(owning.Class)) {
						Write("(GDestroyNotify) ");
						WriteName(owning.Class);
						Write("_Delete");
					}
					else
						Write("free");
					break;
				}
				WriteDestructMethodName(owning);
				break;
			default:
				Write("NULL");
				break;
			}
		}

		void WriteHashEqual(FuType keyType)
		{
			Write(keyType is FuStringType ? "g_str_hash, g_str_equal" : "NULL, NULL");
		}

		void WriteNewHashTable(FuType keyType, FuType? valueType)
		{
			Write("g_hash_table_new");
			if (HasDictionaryDestroy(keyType) || HasDictionaryDestroy(valueType)) {
				Write("_full(");
				WriteHashEqual(keyType);
				Write(", ");
				WriteDictionaryDestroy(keyType);
				Write(", ");
				WriteDictionaryDestroy(valueType);
			}
			else {
				WriteChar('(');
				WriteHashEqual(keyType);
			}
			WriteChar(')');
		}

		void WriteNewTree(FuType keyType, FuType? valueType)
		{
			if (keyType.Id == FuId.StringPtrType && !HasDictionaryDestroy(valueType))
				Write("g_tree_new((GCompareFunc) strcmp");
			else {
				Write("g_tree_new_full(FuTree_Compare");
				switch (keyType) {
				case FuIntegerType:
					this.TreeCompareInteger = true;
					Write("Integer");
					break;
				case FuStringType:
					this.TreeCompareString = true;
					Write("String");
					break;
				default:
					NotSupported(keyType, keyType.ToString());
					break;
				}
				Write(", NULL, ");
				WriteDictionaryDestroy(keyType);
				Write(", ");
				WriteDictionaryDestroy(valueType);
			}
			WriteChar(')');
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			switch (klass.Class.Id) {
			case FuId.ListClass:
			case FuId.StackClass:
				Write("g_array_new(FALSE, FALSE, sizeof(");
				WriteType(klass.GetElementType(), false);
				Write("))");
				break;
			case FuId.QueueClass:
				Write("G_QUEUE_INIT");
				break;
			case FuId.HashSetClass:
				WriteNewHashTable(klass.GetElementType(), null);
				break;
			case FuId.SortedSetClass:
				WriteNewTree(klass.GetElementType(), null);
				break;
			case FuId.DictionaryClass:
				WriteNewHashTable(klass.GetKeyType(), klass.GetValueType());
				break;
			case FuId.SortedDictionaryClass:
				WriteNewTree(klass.GetKeyType(), klass.GetValueType());
				break;
			case FuId.StringWriterClass:
				Write("g_string_new(NULL)");
				break;
			default:
				this.SharedMake = true;
				if (parent > FuPriority.Mul)
					WriteChar('(');
				WriteStaticCastType(klass);
				Write("FuShared_Make(1, sizeof(");
				WriteName(klass.Class);
				Write("), ");
				WriteXstructorPtrs(klass.Class);
				WriteChar(')');
				if (parent > FuPriority.Mul)
					WriteChar(')');
				break;
			}
		}

		static bool IsCollection(FuClass klass)
		{
			switch (klass.Id) {
			case FuId.ListClass:
			case FuId.QueueClass:
			case FuId.StackClass:
			case FuId.HashSetClass:
			case FuId.SortedSetClass:
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
			case FuId.StringWriterClass:
				return true;
			default:
				return false;
			}
		}

		protected override void WriteStorageInit(FuNamedValue def)
		{
			if (IsCollection(def.Type!.AsClassType().Class))
				base.WriteStorageInit(def);
		}

		protected override void WriteVarInit(FuNamedValue def)
		{
			if (def.Value == null && IsHeapAllocated(def.Type!))
				Write(" = NULL");
			else
				base.WriteVarInit(def);
		}

		void WriteAssignTemporary(FuType type, FuExpr? expr)
		{
			Write(" = ");
			if (expr != null)
				WriteCoerced(type, expr!, FuPriority.Argument);
			else
				WriteNewStorage(type);
		}

		int WriteCTemporary(FuType type, FuExpr? expr)
		{
			EnsureChildBlock();
			bool assign = expr != null || (type is FuStorageType storage && IsCollection(storage.Class));
			int id = this.CurrentTemporaries.IndexOf(type);
			if (id < 0) {
				id = this.CurrentTemporaries.Count;
				StartDefinition(type, false, true);
				WriteTemporaryName(id);
				EndDefinition(type);
				if (assign)
					WriteAssignTemporary(type, expr);
				WriteCharLine(';');
				this.CurrentTemporaries.Add(expr!);
			}
			else if (assign) {
				WriteTemporaryName(id);
				WriteAssignTemporary(type, expr);
				WriteCharLine(';');
				this.CurrentTemporaries[id] = expr!;
			}
			return id;
		}

		static bool NeedsOwningTemporary(FuExpr expr) => expr.IsNewString(false) || (expr is FuCallExpr call && expr.Type is FuOwningType && call.Method.Symbol!.Id != FuId.ListLast) || (expr is FuPrefixExpr new_ && new_.Op == FuToken.New);

		protected override void WriteOwningTemporary(FuExpr expr)
		{
			if (NeedsOwningTemporary(expr))
				WriteCTemporary(expr.Type!, expr);
		}

		protected override void WriteTemporariesNotSubstring(FuExpr expr)
		{
			WriteTemporaries(expr);
			if (IsStringSubstring(expr) == null)
				WriteOwningTemporary(expr);
		}

		protected override void WriteArgTemporary(FuMethod method, FuVar param, FuExpr arg)
		{
			if (param.Type is FuOwningType || param.Type!.Id == FuId.TypeParam0NotFinal)
				return;
			if (arg is FuInterpolatedString) {
				switch (method.Id) {
				case FuId.TextWriterWrite:
				case FuId.TextWriterWriteLine:
				case FuId.ConsoleWrite:
				case FuId.ConsoleWriteLine:
					return;
				default:
					break;
				}
			}
			WriteOwningTemporary(arg);
		}

		bool HasTemporariesToDestruct() => this.CurrentTemporaries.Exists(temp => !(temp is FuType));

		protected override void CleanupTemporary(int i, FuExpr temp)
		{
			if (!NeedToDestructType(temp.Type!) || (temp is FuPrefixExpr dynamicObjectLiteral && dynamicObjectLiteral.Inner is FuAggregateInitializer))
				return;
			StartDestructCall(temp.Type!.AsClassType());
			WriteTemporaryName(i);
			WriteLine(");");
		}

		protected override void WriteVar(FuNamedValue def)
		{
			base.WriteVar(def);
			if (NeedToDestruct(def)) {
				FuVar local = (FuVar) def;
				this.VarsToDestruct.Add(local);
			}
		}

		void WriteNumberToGPointerCast(FuType type, FuExpr expr)
		{
			switch (type.Id) {
			case FuId.NIntType:
			case FuId.LongType:
				WriteCall("GSIZE_TO_POINTER", expr);
				break;
			case FuId.FloatType:
			case FuId.DoubleType:
				Write("(union { ");
				Write(type.Name);
				Write(" f; gpointer p; }) { ");
				expr.Accept(this, FuPriority.Argument);
				Write(" }.p");
				break;
			default:
				Debug.Assert(type is FuIntegerType || type is FuEnum);
				WriteCall("GINT_TO_POINTER", expr);
				break;
			}
		}

		void WriteGPointerCast(FuType type, FuExpr expr)
		{
			if (type is FuNumericType || type is FuEnum)
				WriteNumberToGPointerCast(type, expr);
			else if (type.Id == FuId.StringPtrType && expr.Type!.Id == FuId.StringPtrType) {
				Write("(gpointer) ");
				expr.Accept(this, FuPriority.Primary);
			}
			else
				WriteCoerced(type, expr, FuPriority.Argument);
		}

		void WriteAddressOf(FuExpr expr)
		{
			WriteChar('&');
			expr.Accept(this, FuPriority.Primary);
		}

		void WriteGPointerToInt(FuType type)
		{
			Write(type.Id == FuId.NIntType ? "GPOINTER_TO_SIZE(" : "GPOINTER_TO_INT(");
		}

		void WriteGPointerToFloating(FuType type)
		{
			Write("(union { gpointer p; ");
			Write(type.Name);
			Write(" f; }) { ");
		}

		void WriteUnstorage(FuExpr obj)
		{
			if (obj.Type is FuStorageType)
				WriteAddressOf(obj);
			else
				obj.Accept(this, FuPriority.Argument);
		}

		void WriteQueueGet(string function, FuExpr obj, FuPriority parent)
		{
			FuType elementType = obj.Type!.AsClassType().GetElementType();
			bool parenthesis;
			if (parent == FuPriority.Statement)
				parenthesis = false;
			else if (elementType is FuIntegerType && elementType.Id != FuId.LongType) {
				WriteGPointerToInt(elementType);
				parenthesis = true;
			}
			else if (elementType is FuFloatingType) {
				WriteGPointerToFloating(elementType);
				parenthesis = true;
			}
			else {
				parenthesis = parent > FuPriority.Mul;
				if (parenthesis)
					WriteChar('(');
				WriteStaticCastType(elementType);
			}
			Write(function);
			WriteChar('(');
			WriteUnstorage(obj);
			WriteChar(')');
			if (parenthesis) {
				if (elementType is FuFloatingType)
					Write(" }.f");
				else
					WriteChar(')');
			}
		}

		void StartDictionaryLookup(string function, FuExpr obj, FuExpr key)
		{
			Write(function);
			WriteChar('(');
			obj.Accept(this, FuPriority.Argument);
			Write(", ");
			FuType type = obj.Type!.AsClassType().GetKeyType();
			if (type is FuNumericType || type is FuEnum)
				WriteNumberToGPointerCast(type, key);
			else if (key.Type is FuStorageType)
				WriteAddressOf(key);
			else
				key.Accept(this, FuPriority.Argument);
		}

		void StartDictionaryInsert(FuExpr dict, FuExpr key)
		{
			FuClassType type = (FuClassType) dict.Type!;
			Write(type.Class.Id == FuId.SortedDictionaryClass ? "g_tree_insert(" : "g_hash_table_insert(");
			dict.Accept(this, FuPriority.Argument);
			Write(", ");
			WriteGPointerCast(type.GetKeyType(), key);
			Write(", ");
		}

		protected override void WriteAssign(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left is FuBinaryExpr indexing && indexing.Op == FuToken.LeftBracket && indexing.Left.Type is FuClassType dict && dict.Class.TypeParameterCount == 2) {
				StartDictionaryInsert(indexing.Left, indexing.Right!);
				WriteGPointerCast(dict.GetValueType(), expr.Right!);
				WriteChar(')');
			}
			else if (expr.Left.Type!.Id == FuId.StringStorageType) {
				FuExpr? length = IsTrimSubstring(expr);
				if (length != null && parent == FuPriority.Statement) {
					WriteIndexing(expr.Left, length!);
					Write(" = '\\0'");
				}
				else {
					this.StringAssign = true;
					Write("FuString_Assign(&");
					expr.Left.Accept(this, FuPriority.Primary);
					Write(", ");
					WriteStringStorageValue(expr.Right!);
					WriteChar(')');
				}
			}
			else if (expr.Left.Type is FuDynamicPtrType dynamic) {
				if (dynamic.Class.Id == FuId.RegexClass) {
					base.WriteAssign(expr, parent);
				}
				else if (IsUnique(dynamic)) {
					EnsureChildBlock();
					Write("free(");
					expr.Left.Accept(this, FuPriority.Argument);
					WriteLine(");");
					base.WriteAssign(expr, parent);
				}
				else {
					this.SharedAssign = true;
					Write("FuShared_Assign((void **) &");
					expr.Left.Accept(this, FuPriority.Primary);
					Write(", ");
					if (expr.Right is FuSymbolReference) {
						this.SharedAddRef = true;
						WriteCall("FuShared_AddRef", expr.Right!);
					}
					else
						expr.Right!.Accept(this, FuPriority.Argument);
					WriteChar(')');
				}
			}
			else
				base.WriteAssign(expr, parent);
		}

		static FuMethod? GetThrowingMethod(FuExpr expr)
		{
			switch (expr) {
			case FuBinaryExpr binary when binary.Op == FuToken.Assign:
				return GetThrowingMethod(binary.Right!);
			case FuCallExpr call:
				FuMethod method = (FuMethod) call.Method.Symbol!;
				return method.Throws.Count > 0 ? method : null;
			default:
				return null;
			}
		}

		static bool HasListDestroy(FuType type)
		{
			return type is FuStorageType list && (list.Class.Id == FuId.ListClass || list.Class.Id == FuId.StackClass) && NeedToDestructType(list.GetElementType());
		}

		protected override bool HasInitCode(FuNamedValue def)
		{
			if (def.IsAssignableStorage())
				return false;
			return (def is FuField && (def.Value != null || IsHeapAllocated(def.Type!.GetStorageType()))) || (def.Value != null && GetThrowingMethod(def.Value!) != null) || (def.Type!.GetStorageType() is FuStorageType storage && (IsCollection(storage.Class) || storage.Class.Id == FuId.LockClass || NeedsConstructor(storage.Class))) || HasListDestroy(def.Type!) || base.HasInitCode(def);
		}

		FuPriority StartForwardThrow(FuMethod throwingMethod)
		{
			Write("if (");
			switch (throwingMethod.Type!.Id) {
			case FuId.FloatType:
			case FuId.DoubleType:
				IncludeMath();
				Write("isnan(");
				return FuPriority.Argument;
			case FuId.VoidType:
				WriteChar('!');
				return FuPriority.Primary;
			default:
				return FuPriority.Equality;
			}
		}

		void WriteDestruct(FuSymbol symbol)
		{
			if (!NeedToDestruct(symbol))
				return;
			EnsureChildBlock();
			FuType type = symbol.Type!;
			int nesting = 0;
			while (type is FuArrayStorageType array) {
				IncludeStdDef();
				Write("for (ptrdiff_t _i");
				VisitLiteralLong(nesting, FuPriority.Primary);
				Write(" = ");
				VisitLiteralLong(array.Length - 1, FuPriority.Argument);
				Write("; _i");
				VisitLiteralLong(nesting, FuPriority.Primary);
				Write(" >= 0; _i");
				VisitLiteralLong(nesting, FuPriority.Primary);
				WriteLine("--)");
				this.Indent++;
				nesting++;
				type = array.GetElementType();
			}
			FuClassType klass = (FuClassType) type;
			StartDestructCall(klass);
			WriteLocalName(symbol, FuPriority.Primary);
			for (int i = 0; i < nesting; i++) {
				Write("[_i");
				VisitLiteralLong(i, FuPriority.Primary);
				WriteChar(']');
			}
			if (klass.Class.Id == FuId.QueueClass && HasDictionaryDestroy(klass.GetElementType())) {
				Write(", ");
				WriteDictionaryDestroy(klass.GetElementType());
			}
			else if (klass.Class.Id == FuId.StringWriterClass)
				Write(", TRUE");
			WriteLine(");");
			this.Indent -= nesting;
		}

		void WriteDestructAll(FuVar? exceptVar = null)
		{
			for (int i = this.VarsToDestruct.Count; --i >= 0;) {
				FuVar def = this.VarsToDestruct[i];
				if (def != exceptVar)
					WriteDestruct(def);
			}
		}

		void WriteRangeThrowReturnValue(FuRangeType range)
		{
			VisitLiteralLong(range.Min - 1, FuPriority.Equality);
		}

		void WriteThrowReturnValue(FuMethodBase method, bool include)
		{
			switch (method.Type!.Id) {
			case FuId.VoidType:
				Write(method.Id == FuId.Main ? "1" : "false");
				break;
			case FuId.FloatType:
			case FuId.DoubleType:
				if (include)
					IncludeMath();
				Write("NAN");
				break;
			default:
				if (method.Type is FuRangeType range)
					WriteRangeThrowReturnValue(range);
				else
					Write("NULL");
				break;
			}
		}

		void WriteThrow()
		{
			WriteDestructAll();
			Write("return ");
			WriteThrowReturnValue(this.CurrentMethod!, true);
			WriteCharLine(';');
		}

		void EndForwardThrow(FuMethod throwingMethod)
		{
			switch (throwingMethod.Type!.Id) {
			case FuId.FloatType:
			case FuId.DoubleType:
				WriteChar(')');
				break;
			case FuId.VoidType:
				break;
			default:
				Write(" == ");
				if (throwingMethod.Type is FuRangeType range)
					WriteRangeThrowReturnValue(range);
				else
					VisitLiteralNull();
				break;
			}
			WriteChar(')');
			if (this.VarsToDestruct.Count > 0) {
				WriteChar(' ');
				OpenBlock();
				WriteThrow();
				CloseBlock();
			}
			else {
				WriteNewLine();
				this.Indent++;
				WriteThrow();
				this.Indent--;
			}
		}

		protected override void WriteInitCode(FuNamedValue def)
		{
			if (!HasInitCode(def))
				return;
			FuType type = def.Type!;
			int nesting = 0;
			while (type is FuArrayStorageType array) {
				OpenLoop("size_t", nesting++, array.Length);
				type = array.GetElementType();
			}
			if (type is FuStorageType lok && lok.Class.Id == FuId.LockClass) {
				Write("mtx_init(&");
				WriteArrayElement(def, nesting);
				WriteLine(", mtx_plain | mtx_recursive);");
			}
			else if (type is FuStorageType storage && NeedsConstructor(storage.Class)) {
				WriteName(storage.Class);
				Write("_Construct(&");
				WriteArrayElement(def, nesting);
				WriteLine(");");
			}
			else {
				if (def is FuField) {
					WriteArrayElement(def, nesting);
					if (nesting > 0) {
						Write(" = ");
						if (IsHeapAllocated(type))
							Write("NULL");
						else
							def.Value!.Accept(this, FuPriority.Argument);
					}
					else
						WriteVarInit(def);
					WriteCharLine(';');
				}
				if (def.Value != null) {
					FuMethod? throwingMethod = GetThrowingMethod(def.Value!);
					if (throwingMethod != null) {
						StartForwardThrow(throwingMethod!);
						WriteArrayElement(def, nesting);
						EndForwardThrow(throwingMethod!);
					}
				}
			}
			if (HasListDestroy(type)) {
				Write("g_array_set_clear_func(");
				WriteArrayElement(def, nesting);
				Write(", ");
				WriteListFree(type.AsClassType().GetElementType().AsClassType());
				WriteLine(");");
			}
			while (--nesting >= 0)
				CloseBlock();
			base.WriteInitCode(def);
		}

		void WriteMemberAccess(FuType leftType, FuSymbol symbolClass)
		{
			if (leftType is FuStorageType)
				WriteChar('.');
			else
				Write("->");
			for (FuSymbol klass = leftType.AsClassType().Class; klass != symbolClass; klass = klass.Parent!)
				Write("base.");
		}

		protected override void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			WriteMemberAccess(left.Type!, symbol!.Symbol!.Parent!);
		}

		protected override void WriteArrayPtr(FuExpr expr, FuPriority parent)
		{
			if (expr.Type is FuClassType list && list.Class.Id == FuId.ListClass) {
				WriteChar('(');
				WriteType(list.GetElementType(), false);
				Write(" *) ");
				WritePostfix(expr, "->data");
			}
			else
				expr.Accept(this, parent);
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			switch (type) {
			case FuDynamicPtrType dynamic:
				if (IsUnique(dynamic) && expr is FuPrefixExpr prefix) {
					Debug.Assert(prefix.Op == FuToken.New);
					FuDynamicPtrType newClass = (FuDynamicPtrType) prefix.Type!;
					WriteDynamicArrayCast(newClass.GetElementType());
					Write("malloc(");
					prefix.Inner!.Accept(this, FuPriority.Mul);
					Write(" * sizeof(");
					WriteType(newClass.GetElementType(), false);
					Write("))");
				}
				else if (expr is FuSymbolReference && parent != FuPriority.Equality) {
					if (dynamic.Class.Id == FuId.ArrayPtrClass)
						WriteDynamicArrayCast(dynamic.GetElementType());
					else {
						WriteChar('(');
						WriteName(dynamic.Class);
						Write(" *) ");
					}
					this.SharedAddRef = true;
					WriteCall("FuShared_AddRef", expr);
				}
				else if (dynamic.Class.Id != FuId.ArrayPtrClass)
					WriteClassPtr(dynamic.Class, expr, parent);
				else
					base.WriteCoercedInternal(type, expr, parent);
				break;
			case FuClassType klass when klass.Class.Id != FuId.StringClass && klass.Class.Id != FuId.ArrayPtrClass && !(klass is FuStorageType):
				if (klass.Class.Id == FuId.QueueClass && expr.Type is FuStorageType)
					WriteAddressOf(expr);
				else
					WriteClassPtr(klass.Class, expr, parent);
				break;
			default:
				if (type.Id == FuId.StringStorageType)
					WriteStringStorageValue(expr);
				else if (expr.Type!.Id == FuId.StringStorageType)
					expr.Accept(this, parent);
				else
					base.WriteCoercedInternal(type, expr, parent);
				break;
			}
		}

		protected virtual void WriteSubstringEqual(FuCallExpr call, string literal, FuPriority parent, bool not)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			Include("string.h");
			Write("memcmp(");
			WriteStringPtrAdd(call, false);
			Write(", ");
			VisitLiteralString(literal);
			Write(", ");
			VisitLiteralLong(literal.Length, FuPriority.Argument);
			WriteChar(')');
			Write(GetEqOp(not));
			WriteChar('0');
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected void WriteStrCmpArguments(FuExpr? left, FuExpr right)
		{
			WriteChar('(');
			WriteExprOrSwitchValue(left == null, left!, FuPriority.Argument);
			Write(", ");
			right.Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		protected virtual void WriteEqualStringInternal(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			Include("string.h");
			Write("strcmp");
			WriteStrCmpArguments(left, right);
			Write(GetEqOp(not));
			WriteChar('0');
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if ((left == null || left!.Type is FuStringType) && right.Type is FuStringType) {
				if (left != null) {
					FuCallExpr? call = IsStringSubstring(left!);
					if (call != null && right is FuLiteralString literal) {
						FuExpr lengthExpr = GetStringSubstringLength(call!);
						int rightLength = literal.GetAsciiLength();
						if (rightLength >= 0) {
							string rightValue = literal.Value;
							if (lengthExpr is FuLiteralLong leftLength) {
								if (leftLength.Value != rightLength)
									NotYet(left!, "String comparison with unmatched length");
								WriteSubstringEqual(call!, rightValue, parent, not);
							}
							else if (not) {
								if (parent > FuPriority.CondOr)
									WriteChar('(');
								lengthExpr.Accept(this, FuPriority.Equality);
								Write(" != ");
								VisitLiteralLong(rightLength, FuPriority.Equality);
								if (rightLength > 0) {
									Write(" || ");
									WriteSubstringEqual(call!, rightValue, FuPriority.CondOr, true);
								}
								if (parent > FuPriority.CondOr)
									WriteChar(')');
							}
							else {
								if (parent > FuPriority.CondAnd || parent == FuPriority.CondOr)
									WriteChar('(');
								lengthExpr.Accept(this, FuPriority.Equality);
								Write(" == ");
								VisitLiteralLong(rightLength, FuPriority.Equality);
								if (rightLength > 0) {
									Write(" && ");
									WriteSubstringEqual(call!, rightValue, FuPriority.CondAnd, false);
								}
								if (parent > FuPriority.CondAnd || parent == FuPriority.CondOr)
									WriteChar(')');
							}
							return;
						}
					}
				}
				WriteEqualStringInternal(left, right, parent, not);
			}
			else
				base.WriteEqual(left, right, parent, not);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			IncludeStdDef();
			Include("string.h");
			WriteCall("(ptrdiff_t) strlen", expr);
		}

		void WriteStringMethod(string name, FuExpr obj, List<FuExpr> args)
		{
			Include("string.h");
			Write("FuString_");
			WriteCall(name, obj, args[0], args.Count == 2 ? args[1] : null);
		}

		void WriteSizeofCompare(FuType elementType)
		{
			Write(", sizeof(");
			FuId typeId = elementType.Id;
			WriteNumericType(typeId);
			Write("), FuCompare_");
			WriteNumericType(typeId);
			WriteChar(')');
			this.Compares.Add(typeId);
		}

		protected void WriteArrayFill(FuExpr obj, List<FuExpr> args)
		{
			Write("for (");
			Write(args.Count != 1 && GetTypeId(args[2].Type!, true) == FuId.IntType ? "int" : "size_t");
			Write(" _i = 0; _i < ");
			if (args.Count == 1)
				WriteArrayStorageLength(obj, FuPriority.Rel);
			else
				args[2].Accept(this, FuPriority.Rel);
			WriteLine("; _i++)");
			WriteChar('\t');
			obj.Accept(this, FuPriority.Primary);
			WriteChar('[');
			if (args.Count > 1)
				StartAdd(args[1]);
			Write("_i] = ");
			args[0].Accept(this, FuPriority.Argument);
		}

		void WriteListAddInsert(FuExpr obj, bool insert, string function, List<FuExpr> args)
		{
			FuType elementType = obj.Type!.AsClassType().GetElementType();
			int id = WriteCTemporary(elementType, elementType.IsFinal() ? null : args[^1]);
			if (elementType is FuStorageType storage && NeedsConstructor(storage.Class)) {
				WriteName(storage.Class);
				Write("_Construct(&futemp");
				VisitLiteralLong(id, FuPriority.Primary);
				WriteLine(");");
			}
			Write(function);
			WriteChar('(');
			obj.Accept(this, FuPriority.Argument);
			if (insert) {
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
			}
			Write(", futemp");
			VisitLiteralLong(id, FuPriority.Primary);
			WriteChar(')');
			this.CurrentTemporaries[id] = elementType;
		}

		void WriteArgsAndRightParenthesis(FuMethod method, List<FuExpr> args)
		{
			int i = 0;
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				if (i > 0 || method.CallType != FuCallType.Static)
					Write(", ");
				if (i >= args.Count)
					param!.Value!.Accept(this, FuPriority.Argument);
				else
					WriteCoerced(param!.Type!, args[i], FuPriority.Argument);
				i++;
			}
			WriteChar(')');
		}

		void WriteCRegexOptions(List<FuExpr> args)
		{
			if (!WriteRegexOptions(args, "", " | ", "", "G_REGEX_CASELESS", "G_REGEX_MULTILINE", "G_REGEX_DOTALL"))
				WriteChar('0');
		}

		protected void WritePrintfNotInterpolated(List<FuExpr> args, bool newLine)
		{
			Write("\"%");
			switch (args[0].Type) {
			case FuIntegerType intType:
				WritePrintfIntPrefix(intType.Id);
				WriteChar('d');
				break;
			case FuFloatingType:
				WriteChar('g');
				break;
			default:
				WriteChar('s');
				break;
			}
			if (newLine)
				Write("\\n");
			Write("\", ");
			WriteInterpolatedStringArgBase(args[0]);
			WriteChar(')');
		}

		void WriteTextWriterWrite(FuExpr obj, List<FuExpr> args, bool newLine)
		{
			if (args.Count == 0) {
				if (obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass) {
					Write("g_string_append_c(");
					obj.Accept(this, FuPriority.Argument);
					Write(", '\\n'");
				}
				else {
					Write("putc('\\n', ");
					obj.Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
			}
			else if (args[0] is FuInterpolatedString interpolated) {
				Write(obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass ? "g_string_append_printf(" : "fprintf(");
				obj.Accept(this, FuPriority.Argument);
				Write(", ");
				WritePrintf(interpolated, newLine);
			}
			else if (args[0].Type is FuNumericType) {
				Write(obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass ? "g_string_append_printf(" : "fprintf(");
				obj.Accept(this, FuPriority.Argument);
				Write(", ");
				WritePrintfNotInterpolated(args, newLine);
			}
			else if (!newLine) {
				if (obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass)
					WriteCall("g_string_append", obj, args[0]);
				else
					WriteCall("fputs", args[0], obj);
			}
			else if (args[0] is FuLiteralString literal) {
				if (obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass) {
					Write("g_string_append(");
					obj.Accept(this, FuPriority.Argument);
					Write(", ");
					WriteStringLiteralWithNewLine(literal.Value);
				}
				else {
					Write("fputs(");
					WriteStringLiteralWithNewLine(literal.Value);
					Write(", ");
					obj.Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
			}
			else {
				Write(obj.Type!.AsClassType().Class.Id == FuId.StringWriterClass ? "g_string_append_printf(" : "fprintf(");
				obj.Accept(this, FuPriority.Argument);
				Write(", \"%s\\n\", ");
				args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
		}

		void WriteConsoleWrite(List<FuExpr> args, bool newLine)
		{
			Include("stdio.h");
			if (args.Count == 0)
				Write("putchar('\\n')");
			else if (args[0] is FuInterpolatedString interpolated) {
				Write("printf(");
				WritePrintf(interpolated, newLine);
			}
			else if (args[0].Type is FuNumericType) {
				Write("printf(");
				WritePrintfNotInterpolated(args, newLine);
			}
			else if (!newLine) {
				Write("fputs(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", stdout)");
			}
			else
				WriteCall("puts", args[0]);
		}

		static FuClass GetVtblStructClass(FuClass klass)
		{
			while (!klass.AddsVirtualMethods()) {
				FuClass baseClass = (FuClass) klass.Parent!;
				klass = baseClass;
			}
			return klass;
		}

		static FuClass GetVtblPtrClass(FuClass klass)
		{
			for (FuClass? result = null;;) {
				if (klass.AddsVirtualMethods())
					result = klass;
				if (!(klass.Parent is FuClass baseClass))
					return result!;
				klass = baseClass;
			}
		}

		protected void WriteCCall(FuExpr? obj, FuMethod method, List<FuExpr> args)
		{
			FuClass klass = this.CurrentClass;
			FuClass declaringClass = (FuClass) method.Parent!;
			if (IsReferenceTo(obj!, FuId.BasePtr)) {
				WriteName(method);
				Write("(&self->base");
				WriteUpcast(declaringClass, klass.Parent!);
			}
			else {
				if (method.IsAbstractVirtualOrOverride()) {
					FuClass definingClass = declaringClass;
					if (method.CallType == FuCallType.Override) {
						FuClass declaringClass1 = (FuClass) method.GetDeclaringMethod().Parent!;
						declaringClass = declaringClass1;
					}
					if (obj != null)
						klass = obj!.Type!.AsClassType().Class;
					FuClass ptrClass = GetVtblPtrClass(klass);
					FuClass structClass = GetVtblStructClass(definingClass);
					if (structClass != ptrClass) {
						Write("((const ");
						WriteName(structClass);
						Write("Vtbl *) ");
					}
					if (obj != null) {
						obj!.Accept(this, FuPriority.Primary);
						WriteMemberAccess(obj!.Type!, ptrClass);
					}
					else
						WriteSelfForField(ptrClass);
					Write("vtbl");
					if (structClass != ptrClass)
						WriteChar(')');
					Write("->");
					WriteCamelCase(method.Name);
				}
				else
					WriteName(method);
				WriteChar('(');
				if (method.CallType != FuCallType.Static) {
					if (obj != null)
						WriteClassPtr(declaringClass, obj!, FuPriority.Argument);
					else if (klass == declaringClass)
						Write("self");
					else {
						Write("&self->base");
						WriteUpcast(declaringClass, klass.Parent!);
					}
				}
			}
			WriteArgsAndRightParenthesis(method, args);
		}

		void WriteTryParse(string prefix, FuExpr obj, List<FuExpr> args)
		{
			IncludeStdBool();
			Include("errno.h");
			Write(prefix);
			Write("_TryParse(&");
			obj.Accept(this, FuPriority.Primary);
			Write(", ");
			args[0].Accept(this, FuPriority.Argument);
			if (obj.Type is FuIntegerType)
				WriteTryParseRadix(args);
			WriteChar(')');
		}

		protected void WriteStringSubstringStart(FuExpr obj, List<FuExpr> args, FuPriority parent)
		{
			Debug.Assert(args.Count == 1);
			if (parent > FuPriority.Add)
				WriteChar('(');
			WriteAdd(obj, args[0]);
			if (parent > FuPriority.Add)
				WriteChar(')');
		}

		void StartArrayContains(FuExpr obj)
		{
			Write("FuArray_Contains_");
			FuId typeId = obj.Type!.AsClassType().GetElementType().Id;
			switch (typeId) {
			case FuId.None:
				Write("object((const void * const *) ");
				break;
			case FuId.StringPtrType:
			case FuId.StringStorageType:
				typeId = FuId.StringPtrType;
				Include("string.h");
				Write("string((const char * const *) ");
				break;
			default:
				WriteNumericType(typeId);
				Write("((const ");
				WriteNumericType(typeId);
				Write(" *) ");
				break;
			}
			this.Contains.Add(typeId);
		}

		void StartArrayIndexing(FuExpr obj, FuType elementType)
		{
			Write("g_array_index(");
			obj.Accept(this, FuPriority.Argument);
			Write(", ");
			WriteType(elementType, false);
			Write(", ");
		}

		void WriteCMathFloating(string function, List<FuExpr> args)
		{
			IncludeMath();
			WriteLowercase(function);
			if (!args.Exists(arg => arg.Type!.Id == FuId.DoubleType))
				WriteChar('f');
			WriteInParentheses(args);
		}

		bool WriteMathClampMaxMin(FuType type, FuMethod method, List<FuExpr> args)
		{
			switch (type.Id) {
			case FuId.IntType:
				this.IntFunctions.Add(method.Id);
				Write("FuInt_");
				break;
			case FuId.NIntType:
				this.NIntFunctions.Add(method.Id);
				Write("FuNInt_");
				break;
			case FuId.LongType:
				this.LongFunctions.Add(method.Id);
				Write("FuLong_");
				break;
			default:
				return true;
			}
			Write(method.Name);
			WriteInParentheses(args);
			return false;
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
				WriteCCall(obj, method, args);
				break;
			case FuId.EnumFromInt:
				WriteStaticCast(type, args[0]);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				obj!.Accept(this, parent);
				break;
			case FuId.IntTryParse:
				Include("limits.h");
				this.IntFunctions.Add(FuId.IntTryParse);
				WriteTryParse("FuInt", obj!, args);
				break;
			case FuId.NIntTryParse:
				Include("limits.h");
				this.NIntFunctions.Add(FuId.IntTryParse);
				WriteTryParse("FuNInt", obj!, args);
				break;
			case FuId.LongTryParse:
				this.LongFunctions.Add(FuId.IntTryParse);
				WriteTryParse("FuLong", obj!, args);
				break;
			case FuId.FloatTryParse:
				this.FloatTryParse = true;
				WriteTryParse("FuFloat", obj!, args);
				break;
			case FuId.DoubleTryParse:
				this.DoubleTryParse = true;
				WriteTryParse("FuDouble", obj!, args);
				break;
			case FuId.StringContains:
				Include("string.h");
				if (parent > FuPriority.Equality)
					WriteChar('(');
				int c = GetOneAscii(args[0]);
				if (c >= 0) {
					Write("strchr(");
					obj!.Accept(this, FuPriority.Argument);
					Write(", ");
					VisitLiteralChar(c);
					WriteChar(')');
				}
				else
					WriteCall("strstr", obj!, args[0]);
				Write(" != NULL");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.StringEndsWith:
				this.StringEndsWith = true;
				WriteStringMethod("EndsWith", obj!, args);
				break;
			case FuId.StringIndexOf:
				this.StringIndexOf = true;
				IncludeStdDef();
				if (args.Count == 1) {
					Include("string.h");
					Write("FuString_IndexOf(");
					obj!.Accept(this, FuPriority.Argument);
					Write(", ");
					args[0].Accept(this, FuPriority.Argument);
					Write(", 0)");
				}
				else
					WriteStringMethod("IndexOf", obj!, args);
				break;
			case FuId.StringLastIndexOf:
				this.StringLastIndexOf = true;
				IncludeStdDef();
				WriteStringMethod("LastIndexOf", obj!, args);
				break;
			case FuId.StringReplace:
				Include("string.h");
				this.StringAppend = true;
				this.StringReplace = true;
				WriteCall("FuString_Replace", obj!, args[0], args[1]);
				break;
			case FuId.StringStartsWith:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				int c2 = GetOneAscii(args[0]);
				if (c2 >= 0) {
					WritePostfix(obj!, "[0] == ");
					VisitLiteralChar(c2);
				}
				else {
					Include("string.h");
					Write("strncmp(");
					obj!.Accept(this, FuPriority.Argument);
					Write(", ");
					args[0].Accept(this, FuPriority.Argument);
					Write(", strlen(");
					args[0].Accept(this, FuPriority.Argument);
					Write(")) == 0");
				}
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.StringSubstring:
				if (args.Count == 1)
					WriteStringSubstringStart(obj!, args, parent);
				else {
					Include("string.h");
					this.StringSubstring = true;
					Write("FuString_Substring(");
					WriteArrayPtrAdd(obj!, args[0]);
					Write(", ");
					args[1].Accept(this, FuPriority.Argument);
					WriteChar(')');
				}
				break;
			case FuId.StringToLower:
				WriteGlib("g_utf8_strdown(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", -1)");
				break;
			case FuId.StringToUpper:
				WriteGlib("g_utf8_strup(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", -1)");
				break;
			case FuId.ArrayBinarySearchAll:
			case FuId.ArrayBinarySearchPart:
				if (parent > FuPriority.Add)
					WriteChar('(');
				Write("(const ");
				FuType elementType = obj!.Type!.AsClassType().GetElementType();
				WriteType(elementType, false);
				Write(" *) bsearch(&");
				args[0].Accept(this, FuPriority.Primary);
				Write(", ");
				if (args.Count == 1)
					WriteArrayPtr(obj!, FuPriority.Argument);
				else
					WriteArrayPtrAdd(obj!, args[1]);
				Write(", ");
				if (args.Count == 1)
					WriteArrayStorageLength(obj!, FuPriority.Argument);
				else
					args[2].Accept(this, FuPriority.Argument);
				WriteSizeofCompare(elementType);
				Write(" - ");
				WriteArrayPtr(obj!, FuPriority.Mul);
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.ArrayContains:
				StartArrayContains(obj!);
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteArrayStorageLength(obj!, FuPriority.Argument);
				Write(", ");
				WriteUnstorage(args[0]);
				WriteChar(')');
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				Include("string.h");
				FuType elementType2 = obj!.Type!.AsClassType().GetElementType();
				if (IsHeapAllocated(elementType2))
					NotYet(obj!, "CopyTo for this type");
				Write("memcpy(");
				WriteArrayPtrAdd(args[1], args[2]);
				Write(", ");
				WriteArrayPtrAdd(obj!, args[0]);
				Write(", ");
				if (elementType2.Id == FuId.SByteRange || elementType2.Id == FuId.ByteRange)
					args[3].Accept(this, FuPriority.Argument);
				else {
					args[3].Accept(this, FuPriority.Mul);
					Write(" * sizeof(");
					WriteType(elementType2, false);
					WriteChar(')');
				}
				WriteChar(')');
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				if (args[0] is FuLiteral literal && literal.IsDefaultValue()) {
					Include("string.h");
					Write("memset(");
					if (args.Count == 1) {
						obj!.Accept(this, FuPriority.Argument);
						Write(", 0, sizeof(");
						obj!.Accept(this, FuPriority.Argument);
						WriteChar(')');
					}
					else {
						WriteArrayPtrAdd(obj!, args[1]);
						Write(", 0, ");
						args[2].Accept(this, FuPriority.Mul);
						Write(" * sizeof(");
						WriteType(obj!.Type!.AsClassType().GetElementType(), false);
						WriteChar(')');
					}
					WriteChar(')');
				}
				else
					WriteArrayFill(obj!, args);
				break;
			case FuId.ArraySortAll:
				Write("qsort(");
				WriteArrayPtr(obj!, FuPriority.Argument);
				Write(", ");
				WriteArrayStorageLength(obj!, FuPriority.Argument);
				WriteSizeofCompare(obj!.Type!.AsClassType().GetElementType());
				break;
			case FuId.ArraySortPart:
			case FuId.ListSortPart:
				Write("qsort(");
				WriteArrayPtrAdd(obj!, args[0]);
				Write(", ");
				args[1].Accept(this, FuPriority.Argument);
				WriteSizeofCompare(obj!.Type!.AsClassType().GetElementType());
				break;
			case FuId.ListAdd:
			case FuId.StackPush:
				if (obj!.Type!.AsClassType().GetElementType() is FuStorageType storage && (storage.Class.Id == FuId.ArrayStorageClass || (storage.Class.Id == FuId.None && !NeedsConstructor(storage.Class)))) {
					Write("g_array_set_size(");
					obj!.Accept(this, FuPriority.Argument);
					Write(", ");
					WritePostfix(obj!, "->len + 1)");
				}
				else
					WriteListAddInsert(obj!, false, "g_array_append_val", args);
				break;
			case FuId.ListAddRange:
				if (obj!.Type!.AsClassType().GetElementType() is FuNumericType) {
					Write("g_array_append_vals(");
					obj!.Accept(this, FuPriority.Argument);
					Write(", ");
					WritePostfix(args[0], "->data, ");
					WritePostfix(args[0], "->len)");
				}
				else
					NotSupported(obj!, method.Name);
				break;
			case FuId.ListClear:
			case FuId.StackClear:
				Write("g_array_set_size(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", 0)");
				break;
			case FuId.ListContains:
				StartArrayContains(obj!);
				WritePostfix(obj!, "->data, ");
				WritePostfix(obj!, "->len, ");
				WriteUnstorage(args[0]);
				WriteChar(')');
				break;
			case FuId.ListInsert:
				WriteListAddInsert(obj!, true, "g_array_insert_val", args);
				break;
			case FuId.ListLast:
			case FuId.StackPeek:
				StartArrayIndexing(obj!, obj!.Type!.AsClassType().GetElementType());
				WritePostfix(obj!, "->len - 1)");
				break;
			case FuId.ListRemoveAt:
				WriteCall("g_array_remove_index", obj!, args[0]);
				break;
			case FuId.ListRemoveRange:
				WriteCall("g_array_remove_range", obj!, args[0], args[1]);
				break;
			case FuId.ListSortAll:
				Write("g_array_sort(");
				obj!.Accept(this, FuPriority.Argument);
				FuId typeId2 = obj!.Type!.AsClassType().GetElementType().Id;
				Write(", FuCompare_");
				WriteNumericType(typeId2);
				WriteChar(')');
				this.Compares.Add(typeId2);
				break;
			case FuId.QueueClear:
				FuType elementType3 = obj!.Type!.AsClassType().GetElementType();
				if (HasDictionaryDestroy(elementType3)) {
					Write("g_queue_clear_full(");
					WriteUnstorage(obj!);
					Write(", ");
					WriteDictionaryDestroy(elementType3);
				}
				else {
					Write("g_queue_clear(");
					WriteUnstorage(obj!);
				}
				WriteChar(')');
				break;
			case FuId.QueueDequeue:
				WriteQueueGet("g_queue_pop_head", obj!, parent);
				break;
			case FuId.QueueEnqueue:
				Write("g_queue_push_tail(");
				WriteUnstorage(obj!);
				Write(", ");
				WriteGPointerCast(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.QueuePeek:
				WriteQueueGet("g_queue_peek_head", obj!, parent);
				break;
			case FuId.StackPop:
				if (parent == FuPriority.Statement)
					WritePostfix(obj!, "->len--");
				else {
					StartArrayIndexing(obj!, obj!.Type!.AsClassType().GetElementType());
					Write("--");
					WritePostfix(obj!, "->len)");
				}
				break;
			case FuId.HashSetAdd:
				Write("g_hash_table_add(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteGPointerCast(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.HashSetClear:
			case FuId.DictionaryClear:
				WriteCall("g_hash_table_remove_all", obj!);
				break;
			case FuId.HashSetContains:
			case FuId.DictionaryContainsKey:
				StartDictionaryLookup("g_hash_table_contains", obj!, args[0]);
				WriteChar(')');
				break;
			case FuId.HashSetRemove:
			case FuId.DictionaryRemove:
				StartDictionaryLookup("g_hash_table_remove", obj!, args[0]);
				WriteChar(')');
				break;
			case FuId.SortedSetAdd:
				Write("g_tree_insert(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteGPointerCast(obj!.Type!.AsClassType().GetKeyType(), args[0]);
				Write(", NULL)");
				break;
			case FuId.DictionaryAdd:
				StartDictionaryInsert(obj!, args[0]);
				FuClassType valueType = obj!.Type!.AsClassType().GetValueType().AsClassType();
				switch (valueType.Class.Id) {
				case FuId.ListClass:
				case FuId.StackClass:
				case FuId.HashSetClass:
				case FuId.SortedSetClass:
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.StringWriterClass:
					WriteNewStorage(valueType);
					break;
				default:
					if (valueType.Class.IsPublic && valueType.Class.Constructor != null && valueType.Class.Constructor!.Visibility == FuVisibility.Public) {
						WriteName(valueType.Class);
						Write("_New()");
					}
					else {
						Write("malloc(sizeof(");
						WriteType(valueType, false);
						Write("))");
					}
					break;
				}
				WriteChar(')');
				break;
			case FuId.SortedSetClear:
			case FuId.SortedDictionaryClear:
				WriteCall("g_tree_remove_all", obj!);
				break;
			case FuId.SortedSetContains:
			case FuId.SortedDictionaryContainsKey:
				StartDictionaryLookup("g_tree_lookup_extended", obj!, args[0]);
				Write(", NULL, NULL)");
				break;
			case FuId.SortedSetRemove:
			case FuId.SortedDictionaryRemove:
				StartDictionaryLookup("g_tree_remove", obj!, args[0]);
				WriteChar(')');
				break;
			case FuId.TextWriterFlush:
				Include("stdio.h");
				WriteCall("fflush", obj!);
				break;
			case FuId.TextWriterWrite:
				WriteTextWriterWrite(obj!, args, false);
				break;
			case FuId.TextWriterWriteChar:
				if (obj!.Type!.AsClassType().Class.Id == FuId.StringWriterClass)
					WriteCall("g_string_append_c", obj!, args[0]);
				else
					WriteCall("putc", args[0], obj);
				break;
			case FuId.TextWriterWriteCodePoint:
				if (obj!.Type!.AsClassType().Class.Id == FuId.StringWriterClass)
					WriteCall("g_string_append_unichar", obj!, args[0]);
				else {
					Include("stdio.h");
					Include("glib.h");
					this.TextWriterWriteCodePoint = true;
					WriteCall("FuTextWriter_WriteCodePoint", obj!, args[0]);
				}
				break;
			case FuId.TextWriterWriteLine:
				WriteTextWriterWrite(obj!, args, true);
				break;
			case FuId.ConsoleReadLine:
				Include("stdio.h");
				this.ConsoleReadLine = true;
				Write("FuConsole_ReadLine()");
				break;
			case FuId.ConsoleWrite:
				WriteConsoleWrite(args, false);
				break;
			case FuId.ConsoleWriteLine:
				WriteConsoleWrite(args, true);
				break;
			case FuId.StringWriterClear:
				Write("g_string_truncate(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", 0)");
				break;
			case FuId.StringWriterToString:
				WritePostfix(obj!, "->str");
				break;
			case FuId.BitConverterInt32BitsToSingle:
			case FuId.BitConverterInt64BitsToDouble:
			case FuId.BitConverterSingleToInt32Bits:
			case FuId.BitConverterDoubleToInt64Bits:
				Write("(union { ");
				WriteType(method.FirstParameter()!.Type!, false);
				Write(" from; ");
				WriteType(type, false);
				Write(" to; }){ ");
				args[0].Accept(this, FuPriority.Argument);
				Write(" }.to");
				break;
			case FuId.ConvertToBase64String:
				WriteGlib("g_base64_encode(");
				WriteArrayPtrAdd(args[0], args[1]);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.UTF8GetByteCount:
				WriteStringLength(args[0]);
				break;
			case FuId.UTF8GetBytesAlloc:
				if (parent == FuPriority.Primary)
					WriteChar('(');
				IncludeStdInt();
				Write("(const uint8_t *) ");
				args[0].Accept(this, FuPriority.Primary);
				if (parent == FuPriority.Primary)
					WriteChar(')');
				break;
			case FuId.UTF8GetBytesCopy:
				Include("string.h");
				Write("memcpy(");
				WriteArrayPtrAdd(args[1], args[2]);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", strlen(");
				args[0].Accept(this, FuPriority.Argument);
				Write("))");
				break;
			case FuId.UTF8GetString:
				Include("string.h");
				this.StringSubstring = true;
				Write("FuString_Substring((const char *) ");
				WriteArrayPtrAdd(args[0], args[1]);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				WriteCall("getenv", args[0]);
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				IncludeStdInt();
				Include("sys/time.h");
				this.DateTimeOffsetUtcNowToUnixTimeMilliseconds = true;
				Write("FuDateTimeOffset_UtcNow_ToUnixTimeMilliseconds()");
				break;
			case FuId.RegexCompile:
				WriteGlib("g_regex_new(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteCRegexOptions(args);
				Write(", 0, NULL)");
				break;
			case FuId.RegexEscape:
				WriteGlib("g_regex_escape_string(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", -1)");
				break;
			case FuId.RegexIsMatchStr:
				WriteGlib("g_regex_match_simple(");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteCRegexOptions(args);
				Write(", 0)");
				break;
			case FuId.RegexIsMatchRegex:
				Write("g_regex_match(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", 0, NULL)");
				break;
			case FuId.MatchFindStr:
				this.MatchFind = true;
				Write("FuMatch_Find(&");
				obj!.Accept(this, FuPriority.Primary);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteCRegexOptions(args);
				WriteChar(')');
				break;
			case FuId.MatchFindRegex:
				Write("g_regex_match(");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", 0, &");
				obj!.Accept(this, FuPriority.Primary);
				WriteChar(')');
				break;
			case FuId.MatchGetCapture:
				WriteCall("g_match_info_fetch", obj!, args[0]);
				break;
			case FuId.JsonElementParse:
			case FuId.JsonElementIsObject:
			case FuId.JsonElementIsArray:
			case FuId.JsonElementIsString:
			case FuId.JsonElementIsNumber:
			case FuId.JsonElementIsBoolean:
			case FuId.JsonElementIsNull:
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				this.HasJsonElement = true;
				Include("errno.h");
				Include("limits.h");
				IncludeStdBool();
				IncludeStdDef();
				Include("string.h");
				this.StringSubstring = true;
				this.SharedMake = true;
				this.SharedAddRef = true;
				this.IntFunctions.Add(FuId.IntTryParse);
				this.DoubleTryParse = true;
				this.ListFrees.Add(FuId.None);
				WriteCCall(obj, method, args);
				break;
			case FuId.MathMethod:
			case FuId.MathLog2:
			case FuId.MathSqrt:
				WriteCMathFloating(method.Name, args);
				break;
			case FuId.MathAbs:
				switch (args[0].Type!.Id) {
				case FuId.NIntType:
					WriteCall("(ptrdiff_t) llabs", args[0]);
					break;
				case FuId.LongType:
					WriteCall("llabs", args[0]);
					break;
				case FuId.FloatType:
					IncludeMath();
					WriteCall("fabsf", args[0]);
					break;
				case FuId.DoubleType:
				case FuId.FloatIntType:
					IncludeMath();
					WriteCall("fabs", args[0]);
					break;
				default:
					WriteCall("abs", args[0]);
					break;
				}
				break;
			case FuId.MathCeiling:
				WriteCMathFloating("ceil", args);
				break;
			case FuId.MathClamp:
				if (WriteMathClampMaxMin(type, method, args)) {
					IncludeMath();
					Write(type.Id == FuId.DoubleType ? "fmin(fmax(" : "fminf(fmaxf(");
					WriteClampAsMinMax(args);
				}
				break;
			case FuId.MathFusedMultiplyAdd:
				WriteCMathFloating("fma", args);
				break;
			case FuId.MathIsFinite:
				IncludeMath();
				WriteCall("isfinite", args[0]);
				break;
			case FuId.MathIsInfinity:
				IncludeMath();
				WriteCall("isinf", args[0]);
				break;
			case FuId.MathIsNaN:
				IncludeMath();
				WriteCall("isnan", args[0]);
				break;
			case FuId.MathMax:
			case FuId.MathMin:
				if (WriteMathClampMaxMin(type, method, args)) {
					WriteChar('f');
					WriteCMathFloating(method.Name, args);
				}
				break;
			case FuId.MathRound:
				WriteCMathFloating("round", args);
				break;
			case FuId.MathTruncate:
				WriteCMathFloating("trunc", args);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		internal override void VisitCallExpr(FuCallExpr expr, FuPriority parent)
		{
			if (!TryWriteTemporary(expr))
				base.VisitCallExpr(expr, parent);
		}

		void WriteDictionaryIndexing(string function, FuBinaryExpr expr, FuPriority parent)
		{
			FuType valueType = expr.Left.Type!.AsClassType().GetValueType();
			if (valueType is FuIntegerType && valueType.Id != FuId.LongType) {
				WriteGPointerToInt(valueType);
				StartDictionaryLookup(function, expr.Left, expr.Right!);
				Write("))");
			}
			else if (valueType is FuFloatingType) {
				WriteGPointerToFloating(valueType);
				StartDictionaryLookup(function, expr.Left, expr.Right!);
				Write(") }.f");
			}
			else {
				if (parent > FuPriority.Mul)
					WriteChar('(');
				if (valueType is FuStorageType storage && (storage.Class.Id == FuId.None || storage.Class.Id == FuId.ArrayStorageClass))
					WriteDynamicArrayCast(valueType);
				else {
					WriteStaticCastType(valueType);
					if (valueType is FuEnum) {
						Debug.Assert(parent <= FuPriority.Mul, "Should close two parens");
						Write("GPOINTER_TO_INT(");
					}
				}
				StartDictionaryLookup(function, expr.Left, expr.Right!);
				WriteChar(')');
				if (parent > FuPriority.Mul || valueType is FuEnum)
					WriteChar(')');
			}
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left.Type is FuClassType klass) {
				switch (klass.Class.Id) {
				case FuId.ArrayStorageClass:
					if (klass.Id == FuId.MainArgsType) {
						WriteArgsIndexing(expr.Right!);
						return;
					}
					break;
				case FuId.ListClass:
					if (klass.GetElementType() is FuArrayStorageType) {
						WriteChar('(');
						WriteDynamicArrayCast(klass.GetElementType());
						WritePostfix(expr.Left, "->data)[");
						expr.Right!.Accept(this, FuPriority.Argument);
						WriteChar(']');
					}
					else {
						StartArrayIndexing(expr.Left, klass.GetElementType());
						expr.Right!.Accept(this, FuPriority.Argument);
						WriteChar(')');
					}
					return;
				case FuId.DictionaryClass:
					WriteDictionaryIndexing("g_hash_table_lookup", expr, parent);
					return;
				case FuId.SortedDictionaryClass:
					WriteDictionaryIndexing("g_tree_lookup", expr, parent);
					return;
				default:
					break;
				}
			}
			base.WriteIndexingExpr(expr, parent);
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Plus:
				if (expr.Type!.Id == FuId.StringStorageType) {
					if (TryWriteTemporary(expr))
						return;
					this.StringFormat = true;
					Include("stdarg.h");
					Include("stdio.h");
					Write("FuString_Format(\"%s%s\", ");
					expr.Left.Accept(this, FuPriority.Argument);
					Write(", ");
					expr.Right!.Accept(this, FuPriority.Argument);
					WriteChar(')');
					return;
				}
				break;
			case FuToken.Equal:
			case FuToken.NotEqual:
			case FuToken.Greater:
				FuExpr? str = IsStringEmpty(expr);
				if (str != null) {
					WritePostfix(str!, expr.Op == FuToken.Equal ? "[0] == '\\0'" : "[0] != '\\0'");
					return;
				}
				break;
			case FuToken.AddAssign:
				if (expr.Left.Type!.Id == FuId.StringStorageType) {
					if (expr.Right is FuInterpolatedString rightInterpolated) {
						this.StringAssign = true;
						Write("FuString_Assign(&");
						expr.Left.Accept(this, FuPriority.Primary);
						this.StringFormat = true;
						Include("stdarg.h");
						Include("stdio.h");
						Write(", FuString_Format(\"%s");
						WritePrintfFormat(rightInterpolated);
						Write("\", ");
						expr.Left.Accept(this, FuPriority.Argument);
						WriteInterpolatedStringArgs(rightInterpolated);
						WriteChar(')');
					}
					else {
						Include("string.h");
						this.StringAppend = true;
						Write("FuString_Append(&");
						expr.Left.Accept(this, FuPriority.Primary);
						Write(", ");
						expr.Right!.Accept(this, FuPriority.Argument);
					}
					WriteChar(')');
					return;
				}
				break;
			case FuToken.Is:
				NotSupported(expr, "'is' operator");
				break;
			default:
				break;
			}
			base.VisitBinaryExpr(expr, parent);
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource_");
			WriteResourceName(name);
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			NotSupported(expr, "Lambda expression");
		}

		void WriteDestructLoopOrSwitch(FuCondCompletionStatement loopOrSwitch)
		{
			for (int i = this.VarsToDestruct.Count; --i >= 0;) {
				FuVar def = this.VarsToDestruct[i];
				if (!loopOrSwitch.Encloses(def))
					break;
				WriteDestruct(def);
			}
		}

		void TrimVarsToDestruct(int i)
		{
			this.VarsToDestruct.RemoveRange(i, this.VarsToDestruct.Count - i);
		}

		protected override void CleanupBlock(FuBlock statement)
		{
			int i = this.VarsToDestruct.Count;
			for (; i > 0; i--) {
				FuVar def = this.VarsToDestruct[i - 1];
				if (def.Parent != statement)
					break;
				if (statement.CompletesNormally())
					WriteDestruct(def);
			}
			TrimVarsToDestruct(i);
		}

		internal override void VisitBlock(FuBlock statement)
		{
			bool wasConditionVarInScope = this.ConditionVarInScope;
			base.VisitBlock(statement);
			this.ConditionVarInScope = wasConditionVarInScope;
		}

		internal override void VisitBreak(FuBreak statement)
		{
			WriteDestructLoopOrSwitch(statement.LoopOrSwitch);
			base.VisitBreak(statement);
		}

		internal override void VisitContinue(FuContinue statement)
		{
			WriteDestructLoopOrSwitch(statement.Loop);
			base.VisitContinue(statement);
		}

		internal override void VisitExpr(FuExpr statement)
		{
			FuMethod? throwingMethod = GetThrowingMethod(statement);
			if (throwingMethod != null) {
				WriteTemporaries(statement);
				EnsureChildBlock();
				statement.Accept(this, StartForwardThrow(throwingMethod!));
				EndForwardThrow(throwingMethod!);
				CleanupTemporaries();
			}
			else if (NeedsOwningTemporary(statement)) {
				FuClassType klass = (FuClassType) statement.Type!;
				WriteTemporaries(statement);
				WriteDestructMethodName(klass);
				WriteChar('(');
				statement.Accept(this, FuPriority.Argument);
				if (klass.Class.Id == FuId.StringWriterClass)
					Write(", TRUE");
				WriteLine(");");
				CleanupTemporaries();
			}
			else
				base.VisitExpr(statement);
		}

		void StartForeachHashTable(FuForeach statement)
		{
			OpenBlock();
			WriteLine("GHashTableIter fudictit;");
			Write("g_hash_table_iter_init(&fudictit, ");
			statement.Collection.Accept(this, FuPriority.Argument);
			WriteLine(");");
		}

		void WriteDictIterVar(FuNamedValue iter, string value)
		{
			WriteTypeAndName(iter);
			Write(" = ");
			if (iter.Type is FuIntegerType && iter.Type!.Id != FuId.LongType) {
				WriteGPointerToInt(iter.Type!);
				Write(value);
				WriteChar(')');
			}
			else if (iter.Type is FuFloatingType) {
				Write("*(const ");
				Write(iter.Type!.Name);
				Write(" *) &");
				Write(value);
			}
			else {
				WriteStaticCastType(iter.Type!);
				Write(value);
			}
			WriteCharLine(';');
		}

		internal override void VisitForeach(FuForeach statement)
		{
			if (statement.Collection.Type is FuClassType klass) {
				string element = statement.GetVar().Name;
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Write("for (");
					WriteStringPtrType();
					WriteCamelCaseNotKeyword(element);
					Write(" = ");
					statement.Collection.Accept(this, FuPriority.Argument);
					Write("; *");
					WriteCamelCaseNotKeyword(element);
					Write(" != '\\0'; ");
					WriteCamelCaseNotKeyword(element);
					Write("++)");
					WriteChild(statement.Body);
					break;
				case FuId.ArrayStorageClass:
					Write("for (int ");
					WriteCamelCaseNotKeyword(element);
					if (klass.Id == FuId.MainArgsType) {
						Write(" = 1; ");
						WriteCamelCaseNotKeyword(element);
						Write(" < argc");
					}
					else {
						Write(" = 0; ");
						WriteCamelCaseNotKeyword(element);
						Write(" < ");
						FuArrayStorageType array = (FuArrayStorageType) klass;
						VisitLiteralLong(array.Length, FuPriority.Rel);
					}
					Write("; ");
					WriteCamelCaseNotKeyword(element);
					Write("++)");
					WriteChild(statement.Body);
					break;
				case FuId.ListClass:
					Write("for (");
					FuType elementType = klass.GetElementType();
					WriteType(elementType, false);
					Write(" const *");
					WriteCamelCaseNotKeyword(element);
					Write(" = (");
					WriteType(elementType, false);
					Write(" const *) ");
					WritePostfix(statement.Collection, "->data, ");
					for (; elementType.IsArray(); elementType = elementType.AsClassType().GetElementType())
						WriteChar('*');
					if (elementType is FuClassType elementClass && (elementClass.Class.Id == FuId.ListClass || !(elementType is FuStorageType)))
						Write("* const ");
					Write("*fuend = ");
					WriteCamelCaseNotKeyword(element);
					Write(" + ");
					WritePostfix(statement.Collection, "->len; ");
					WriteCamelCaseNotKeyword(element);
					Write(" < fuend; ");
					WriteCamelCaseNotKeyword(element);
					Write("++)");
					WriteChild(statement.Body);
					break;
				case FuId.HashSetClass:
					StartForeachHashTable(statement);
					WriteLine("gpointer fukey;");
					Write("while (g_hash_table_iter_next(&fudictit, &fukey, NULL)) ");
					OpenBlock();
					WriteDictIterVar(statement.GetVar(), "fukey");
					FlattenBlock(statement.Body);
					CloseBlock();
					CloseBlock();
					break;
				case FuId.SortedSetClass:
					Write("for (GTreeNode *fusetit = g_tree_node_first(");
					statement.Collection.Accept(this, FuPriority.Argument);
					Write("); fusetit != NULL; fusetit = g_tree_node_next(fusetit)) ");
					OpenBlock();
					WriteDictIterVar(statement.GetVar(), "g_tree_node_key(fusetit)");
					FlattenBlock(statement.Body);
					CloseBlock();
					break;
				case FuId.DictionaryClass:
					StartForeachHashTable(statement);
					WriteLine("gpointer fukey, fuvalue;");
					Write("while (g_hash_table_iter_next(&fudictit, &fukey, &fuvalue)) ");
					OpenBlock();
					WriteDictIterVar(statement.GetVar(), "fukey");
					WriteDictIterVar(statement.GetValueVar(), "fuvalue");
					FlattenBlock(statement.Body);
					CloseBlock();
					CloseBlock();
					break;
				case FuId.SortedDictionaryClass:
					Write("for (GTreeNode *fudictit = g_tree_node_first(");
					statement.Collection.Accept(this, FuPriority.Argument);
					Write("); fudictit != NULL; fudictit = g_tree_node_next(fudictit)) ");
					OpenBlock();
					WriteDictIterVar(statement.GetVar(), "g_tree_node_key(fudictit)");
					WriteDictIterVar(statement.GetValueVar(), "g_tree_node_value(fudictit)");
					FlattenBlock(statement.Body);
					CloseBlock();
					break;
				default:
					NotSupported(statement.Collection, klass.Class.Name);
					break;
				}
			}
			else
				NotSupported(statement.Collection, statement.Collection.Type!.ToString());
		}

		protected override void StartIf(FuExpr expr)
		{
			if (HasTemporariesToDestruct()) {
				if (!this.ConditionVarInScope) {
					this.ConditionVarInScope = true;
					Write("bool ");
				}
				Write("fucondition = ");
				expr.Accept(this, FuPriority.Argument);
				WriteCharLine(';');
				CleanupTemporaries();
				Write("if (fucondition)");
			}
			else
				base.StartIf(expr);
		}

		internal override void VisitLock(FuLock statement)
		{
			Write("mtx_lock(&");
			statement.Lock.Accept(this, FuPriority.Primary);
			WriteLine(");");
			statement.Body.AcceptStatement(this);
			Write("mtx_unlock(&");
			statement.Lock.Accept(this, FuPriority.Primary);
			WriteLine(");");
		}

		void WriteReturnVoidNoException()
		{
			WriteLine(this.CurrentMethod!.Id == FuId.Main ? "return 0;" : "return true;");
		}

		internal override void VisitReturn(FuReturn statement)
		{
			switch (statement.Value) {
			case null:
			case FuLiteral:
				WriteDestructAll();
				if (statement.Value == null && this.CurrentMethod!.Throws.Count > 0)
					WriteReturnVoidNoException();
				else
					base.VisitReturn(statement);
				break;
			case FuSymbolReference symbol when symbol.Symbol is FuVar local:
				if (this.VarsToDestruct.Contains(local)) {
					WriteDestructAll(local);
					Write("return ");
					if (this.CurrentMethod!.Type is FuClassType resultPtr && !(resultPtr is FuStorageType))
						WriteClassPtr(resultPtr.Class, symbol, FuPriority.Argument);
					else
						symbol.Accept(this, FuPriority.Argument);
					WriteCharLine(';');
				}
				else {
					WriteDestructAll();
					base.VisitReturn(statement);
				}
				break;
			default:
				WriteTemporaries(statement.Value!);
				FuMethod? throwingMethod = this.CurrentMethod!.Type is FuNumericType ? GetThrowingMethod(statement.Value!) : null;
				if (throwingMethod != null && (this.CurrentMethod!.Type is FuRangeType methodRange ? throwingMethod!.Type is FuRangeType throwingRange && methodRange.Min == throwingRange.Min : throwingMethod!.Type is FuFloatingType))
					throwingMethod = null;
				if (throwingMethod == null && this.VarsToDestruct.Count == 0 && !HasTemporariesToDestruct()) {
					WriteDestructAll();
					base.VisitReturn(statement);
				}
				else {
					EnsureChildBlock();
					StartDefinition(this.CurrentMethod!.Type!, true, true);
					Write("returnValue = ");
					WriteCoerced(this.CurrentMethod!.Type!, statement.Value!, FuPriority.Argument);
					WriteCharLine(';');
					CleanupTemporaries();
					WriteDestructAll();
					if (throwingMethod != null) {
						StartForwardThrow(throwingMethod!);
						Write("returnValue");
						EndForwardThrow(throwingMethod!);
					}
					WriteLine("return returnValue;");
				}
				break;
			}
		}

		protected override bool NeedsSwitchVar(FuExpr expr)
		{
			if (expr is FuCallExpr substring) {
				FuId id = substring.Method.Symbol!.Id;
				if ((id == FuId.StringSubstring && substring.Method.Left!.IsLocalReference()) || id == FuId.UTF8GetString)
					return !substring.Arguments.TrueForAll(arg => arg.IsConst(true) || arg.IsLocalReference());
			}
			return base.NeedsSwitchVar(expr);
		}

		protected override void WriteSwitchCaseBody(List<FuStatement> statements)
		{
			if (statements[0] is FuVar || (statements[0] is FuConst konst && konst.Type is FuArrayStorageType))
				WriteCharLine(';');
			int varsToDestructCount = this.VarsToDestruct.Count;
			WriteStatements(statements);
			TrimVarsToDestruct(varsToDestructCount);
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			if (statement.IsTypeMatching())
				NotSupported(statement, "Type-matching 'switch'");
			else
				base.VisitSwitch(statement);
		}

		internal override void VisitThrow(FuThrow statement)
		{
			WriteThrow();
		}

		bool TryWriteCallAndReturn(List<FuStatement> statements, int lastCallIndex, FuExpr? returnValue)
		{
			if (this.VarsToDestruct.Count > 0)
				return false;
			for (int i = 0; i < lastCallIndex; i++) {
				if (statements[i] is FuVar def && NeedToDestruct(def))
					return false;
			}
			if (!(statements[lastCallIndex] is FuExpr call))
				return false;
			FuMethod? throwingMethod = GetThrowingMethod(call);
			if (throwingMethod == null)
				return false;
			WriteFirstStatements(statements, lastCallIndex);
			Write("return ");
			if (throwingMethod!.Type is FuNumericType) {
				if (throwingMethod!.Type is FuRangeType range) {
					call.Accept(this, FuPriority.Equality);
					Write(" != ");
					WriteRangeThrowReturnValue(range);
				}
				else {
					IncludeMath();
					WriteCall("!isnan", call);
				}
			}
			else if (throwingMethod!.Type!.Id == FuId.VoidType)
				call.Accept(this, FuPriority.Select);
			else {
				call.Accept(this, FuPriority.Equality);
				Write(" != NULL");
			}
			if (returnValue != null) {
				Write(" ? ");
				returnValue!.Accept(this, FuPriority.Select);
				Write(" : ");
				WriteThrowReturnValue(this.CurrentMethod!, true);
			}
			else if (this.CurrentMethod!.Id == FuId.Main)
				Write(" ? 0 : 1");
			WriteCharLine(';');
			return true;
		}

		protected override void WriteStatements(List<FuStatement> statements)
		{
			int i = statements.Count - 2;
			if (i >= 0 && statements[i + 1] is FuReturn ret && TryWriteCallAndReturn(statements, i, ret.Value))
				return;
			base.WriteStatements(statements);
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WriteNewLine();
			WriteDoc(enu.Documentation);
			Write("typedef enum ");
			OpenBlock();
			enu.AcceptValues(this);
			WriteNewLine();
			this.Indent--;
			Write("} ");
			WriteName(enu);
			WriteCharLine(';');
		}

		void WriteTypedef(FuClass klass)
		{
			if (klass.CallType == FuCallType.Static || klass.Id == FuId.ExceptionClass)
				return;
			Write("typedef struct ");
			WriteName(klass);
			WriteChar(' ');
			WriteName(klass);
			WriteCharLine(';');
		}

		protected void WriteTypedefs(FuProgram program, bool pub)
		{
			for (FuSymbol? type = program.First; type != null; type = type!.Next) {
				switch (type) {
				case FuClass klass:
					if (klass.IsPublic == pub)
						WriteTypedef(klass);
					break;
				case FuEnum enu:
					if ((enu.IsPublic || this.WrittenTypes.Contains(enu)) == pub)
						WriteEnum(enu);
					break;
				default:
					throw new NotImplementedException();
				}
			}
		}

		void WriteInstanceParameters(FuMethod method)
		{
			WriteChar('(');
			if (!method.IsMutator())
				Write("const ");
			WriteName(method.Parent!);
			Write(" *self");
			WriteRemainingParameters(method, false, false);
		}

		void WriteSignature(FuMethod method)
		{
			FuClass klass = (FuClass) method.Parent!;
			if (!klass.IsPublic || method.Visibility != FuVisibility.Public)
				Write("static ");
			WriteReturnType(method);
			WriteName(klass);
			WriteChar('_');
			Write(method.Name);
			if (method.CallType != FuCallType.Static)
				WriteInstanceParameters(method);
			else if (method.Parameters.Count() == 0)
				Write("(void)");
			else
				WriteParameters(method, false);
		}

		void WriteVtblFields(FuClass klass)
		{
			if (klass.Parent is FuClass baseClass)
				WriteVtblFields(baseClass);
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMethod method && method.IsAbstractOrVirtual()) {
					WriteReturnType(method);
					Write("(*");
					WriteCamelCase(method.Name);
					WriteChar(')');
					WriteInstanceParameters(method);
					WriteCharLine(';');
				}
			}
		}

		void WriteVtblStruct(FuClass klass)
		{
			Write("typedef struct ");
			OpenBlock();
			WriteVtblFields(klass);
			this.Indent--;
			Write("} ");
			WriteName(klass);
			WriteLine("Vtbl;");
		}

		protected virtual string GetConst(FuArrayStorageType array) => "const ";

		protected override void WriteConst(FuConst konst)
		{
			if (konst.Type is FuArrayStorageType array) {
				Write("static ");
				Write(GetConst(array));
				if (array.GetElementType() is FuStringType) {
					Write("char *const ");
					WriteName(konst);
					EndDefinition(konst.Type!);
				}
				else
					WriteTypeAndName(konst);
				Write(" = ");
				konst.Value!.Accept(this, FuPriority.Argument);
				WriteCharLine(';');
			}
			else if (konst.Visibility == FuVisibility.Public) {
				Write("#define ");
				WriteName(konst);
				WriteChar(' ');
				konst.Value!.Accept(this, FuPriority.Primary);
				WriteNewLine();
			}
		}

		protected override void WriteField(FuField field)
		{
			throw new NotImplementedException();
		}

		static bool HasVtblValue(FuClass klass)
		{
			if (klass.CallType == FuCallType.Static || klass.CallType == FuCallType.Abstract)
				return false;
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMethod method) {
					switch (method.CallType) {
					case FuCallType.Virtual:
					case FuCallType.Override:
					case FuCallType.Sealed:
						return true;
					default:
						break;
					}
				}
			}
			return false;
		}

		protected override bool NeedsConstructor(FuClass klass)
		{
			if (klass.Id == FuId.MatchClass)
				return false;
			return base.NeedsConstructor(klass) || HasVtblValue(klass) || (klass.Parent is FuClass baseClass && NeedsConstructor(baseClass));
		}

		void WriteXstructorSignature(string name, FuClass klass)
		{
			Write("static void ");
			WriteName(klass);
			WriteChar('_');
			Write(name);
			WriteChar('(');
			WriteName(klass);
			Write(" *self)");
		}

		protected void WriteSignatures(FuClass klass, bool pub)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				switch (symbol) {
				case FuConst konst when (klass.IsPublic && konst.Visibility == FuVisibility.Public) == pub:
					if (pub) {
						WriteNewLine();
						WriteDoc(konst.Documentation);
					}
					WriteConst(konst);
					break;
				case FuMethod method when method.IsLive && (klass.IsPublic && method.Visibility == FuVisibility.Public) == pub && method.CallType != FuCallType.Abstract && method.Id != FuId.Main:
					WriteNewLine();
					WriteMethodDoc(method);
					WriteSignature(method);
					WriteCharLine(';');
					break;
				default:
					break;
				}
			}
		}

		protected override void WriteClassInternal(FuClass klass)
		{
			if (klass.Id == FuId.ExceptionClass)
				return;
			this.CurrentClass = klass;
			if (klass.CallType != FuCallType.Static) {
				WriteNewLine();
				if (klass.AddsVirtualMethods())
					WriteVtblStruct(klass);
				WriteDoc(klass.Documentation);
				Write("struct ");
				WriteName(klass);
				WriteChar(' ');
				OpenBlock();
				if (GetVtblPtrClass(klass) == klass) {
					Write("const ");
					WriteName(klass);
					WriteLine("Vtbl *vtbl;");
				}
				if (klass.Parent is FuClass) {
					WriteName(klass.Parent!);
					WriteLine(" base;");
				}
				for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
					switch (symbol) {
					case FuField field:
						if (this.InHeaderFile && field.Type is FuEnum enu)
							this.WrittenTypes.Add(enu);
						WriteDoc(field.Documentation);
						WriteTypeAndName(field);
						WriteCharLine(';');
						break;
					case FuNative nat:
						VisitNative(nat);
						break;
					default:
						break;
					}
				}
				this.Indent--;
				WriteLine("};");
				if (NeedsConstructor(klass)) {
					WriteXstructorSignature("Construct", klass);
					WriteCharLine(';');
				}
				if (NeedsDestructor(klass)) {
					WriteXstructorSignature("Destruct", klass);
					WriteCharLine(';');
				}
			}
			WriteSignatures(klass, false);
		}

		void WriteVtbl(FuClass definingClass, FuClass declaringClass)
		{
			if (declaringClass.Parent is FuClass baseClass)
				WriteVtbl(definingClass, baseClass);
			for (FuSymbol? symbol = declaringClass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMethod declaredMethod && declaredMethod.IsAbstractOrVirtual()) {
					FuSymbol definedMethod = definingClass.TryLookup(declaredMethod.Name, false)!;
					if (declaredMethod != definedMethod) {
						WriteChar('(');
						WriteReturnType(declaredMethod);
						Write("(*)");
						WriteInstanceParameters(declaredMethod);
						Write(") ");
					}
					WriteName(definedMethod);
					WriteCharLine(',');
				}
			}
		}

		protected void WriteConstructor(FuClass klass)
		{
			if (!NeedsConstructor(klass))
				return;
			WriteNewLine();
			WriteXstructorSignature("Construct", klass);
			WriteNewLine();
			OpenBlock();
			if (klass.Parent is FuClass baseClass && NeedsConstructor(baseClass)) {
				WriteName(baseClass);
				WriteLine("_Construct(&self->base);");
			}
			if (HasVtblValue(klass)) {
				FuClass structClass = GetVtblStructClass(klass);
				Write("static const ");
				WriteName(structClass);
				Write("Vtbl vtbl = ");
				OpenBlock();
				WriteVtbl(klass, structClass);
				this.Indent--;
				WriteLine("};");
				FuClass ptrClass = GetVtblPtrClass(klass);
				WriteSelfForField(ptrClass);
				Write("vtbl = ");
				if (ptrClass != structClass) {
					Write("(const ");
					WriteName(ptrClass);
					Write("Vtbl *) ");
				}
				WriteLine("&vtbl;");
			}
			this.ConditionVarInScope = false;
			WriteConstructorBody(klass);
			CloseBlock();
		}

		void WriteDestructFields(FuSymbol? symbol)
		{
			if (symbol != null) {
				WriteDestructFields(symbol!.Next);
				if (symbol is FuField field)
					WriteDestruct(field);
			}
		}

		protected void WriteDestructor(FuClass klass)
		{
			if (!NeedsDestructor(klass))
				return;
			WriteNewLine();
			WriteXstructorSignature("Destruct", klass);
			WriteNewLine();
			OpenBlock();
			WriteDestructFields(klass.First);
			if (klass.Parent is FuClass baseClass && NeedsDestructor(baseClass)) {
				WriteName(baseClass);
				WriteLine("_Destruct(&self->base);");
			}
			CloseBlock();
		}

		void WriteNewDelete(FuClass klass, bool define)
		{
			if (!klass.IsPublic || klass.Constructor == null || klass.Constructor!.Visibility != FuVisibility.Public)
				return;
			WriteNewLine();
			WriteName(klass);
			Write(" *");
			WriteName(klass);
			Write("_New(void)");
			if (define) {
				WriteNewLine();
				OpenBlock();
				WriteName(klass);
				Write(" *self = (");
				WriteName(klass);
				Write(" *) malloc(sizeof(");
				WriteName(klass);
				WriteLine("));");
				if (NeedsConstructor(klass)) {
					WriteLine("if (self != NULL)");
					this.Indent++;
					WriteName(klass);
					WriteLine("_Construct(self);");
					this.Indent--;
				}
				WriteLine("return self;");
				CloseBlock();
				WriteNewLine();
			}
			else
				WriteCharLine(';');
			Write("void ");
			WriteName(klass);
			Write("_Delete(");
			WriteName(klass);
			Write(" *self)");
			if (define) {
				WriteNewLine();
				OpenBlock();
				if (NeedsDestructor(klass)) {
					WriteLine("if (self == NULL)");
					this.Indent++;
					WriteLine("return;");
					this.Indent--;
					WriteName(klass);
					WriteLine("_Destruct(self);");
				}
				WriteLine("free(self);");
				CloseBlock();
			}
			else
				WriteCharLine(';');
		}

		static bool CanThrow(FuType type)
		{
			switch (type.Id) {
			case FuId.VoidType:
			case FuId.FloatType:
			case FuId.DoubleType:
				return true;
			default:
				switch (type) {
				case FuRangeType:
					return true;
				case FuStorageType:
					return false;
				case FuClassType:
					return !type.Nullable;
				default:
					return false;
				}
			}
		}

		protected override void WriteMethod(FuMethod method)
		{
			if (!method.IsLive || method.CallType == FuCallType.Abstract)
				return;
			if (method.Throws.Count > 0 && !CanThrow(method.Type!))
				NotSupported(method, "Throwing from this method type");
			WriteNewLine();
			if (method.Id == FuId.Main) {
				Write("int main(");
				Write(method.Parameters.Count() == 1 ? "int argc, char **argv)" : "void)");
			}
			else {
				WriteSignature(method);
				for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
					if (NeedToDestruct(param!))
						this.VarsToDestruct.Add(param!);
				}
			}
			WriteNewLine();
			this.CurrentMethod = method;
			this.ConditionVarInScope = false;
			OpenBlock();
			if (method.Body is FuBlock block) {
				List<FuStatement> statements = block.Statements;
				if (!block.CompletesNormally())
					WriteStatements(statements);
				else if (method.Throws.Count > 0 && method.Type!.Id == FuId.VoidType) {
					if (statements.Count == 0 || !TryWriteCallAndReturn(statements, statements.Count - 1, null)) {
						WriteStatements(statements);
						WriteDestructAll();
						WriteReturnVoidNoException();
					}
				}
				else {
					WriteStatements(statements);
					WriteDestructAll();
				}
			}
			else
				method.Body!.AcceptStatement(this);
			this.VarsToDestruct.Clear();
			CloseBlock();
			this.CurrentMethod = null;
		}

		void StartLibraryMethod(string type, string klassName, string method, string paramType)
		{
			WriteNewLine();
			Write("static ");
			Write(type);
			Write(" Fu");
			Write(klassName);
			WriteChar('_');
			Write(method);
			WriteChar('(');
			Write(paramType);
		}

		void WriteIntMaxMin(string klassName, string method, string type, int op)
		{
			StartLibraryMethod(type, klassName, method, type);
			Write(" x, ");
			Write(type);
			WriteLine(" y)");
			OpenBlock();
			Write("return x ");
			WriteChar(op);
			WriteLine(" y ? x : y;");
			CloseBlock();
		}

		void StartTryParseLibrary(string klassName, string type, string baseParam)
		{
			StartLibraryMethod("bool", klassName, "TryParse", type);
			Write(" *result, const char *str");
			Write(baseParam);
			WriteCharLine(')');
			OpenBlock();
			WriteLine("if (*str == '\\0')");
			WriteLine("\treturn false;");
			WriteLine("char *end;");
			WriteLine("errno = 0;");
		}

		void WriteIntLibrary(string klassName, string type, SortedSet<FuId> methods)
		{
			if (methods.Contains(FuId.MathMin))
				WriteIntMaxMin(klassName, "Min", type, '<');
			if (methods.Contains(FuId.MathMax))
				WriteIntMaxMin(klassName, "Max", type, '>');
			if (methods.Contains(FuId.MathClamp)) {
				StartLibraryMethod(type, klassName, "Clamp", type);
				Write(" x, ");
				Write(type);
				Write(" minValue, ");
				Write(type);
				WriteLine(" maxValue)");
				OpenBlock();
				WriteLine("return x < minValue ? minValue : x > maxValue ? maxValue : x;");
				CloseBlock();
			}
			if (methods.Contains(FuId.IntTryParse)) {
				StartTryParseLibrary(klassName, type, ", int base");
				if (klassName == "Int") {
					WriteLine("long l = strtol(str, &end, base);");
					WriteLine("bool ok = l >= INT_MIN && l <= INT_MAX && *end == '\\0' && errno == 0;");
					WriteLine("*result = ok ? (int) l : 0;");
					WriteLine("return ok;");
				}
				else if (klassName == "NInt") {
					WriteLine("*result =");
					WriteLine("#if PTRDIFF_MAX == LONG_MAX");
					WriteLine("\tstrtol");
					WriteLine("#else");
					WriteLine("\tstrtoll");
					WriteLine("#endif");
					WriteLine("\t(str, &end, base);");
					WriteLine("return *end == '\\0' && errno == 0;");
				}
				else {
					WriteLine("*result = strtoll(str, &end, base);");
					WriteLine("return *end == '\\0' && errno == 0;");
				}
				CloseBlock();
			}
		}

		void WriteClassCode(FuClass klass)
		{
			this.CurrentClass = klass;
			WriteConstructor(klass);
			WriteDestructor(klass);
			WriteNewDelete(klass, true);
			WriteMethods(klass);
		}

		void WriteLibrary(FuProgram program)
		{
			WriteIntLibrary("Int", "int", this.IntFunctions);
			WriteIntLibrary("NInt", "ptrdiff_t", this.NIntFunctions);
			WriteIntLibrary("Long", "int64_t", this.LongFunctions);
			if (this.FloatTryParse) {
				StartTryParseLibrary("Float", "float", "");
				WriteLine("*result = strtof(str, &end);");
				WriteLine("return *end == '\\0' && errno == 0;");
				CloseBlock();
			}
			if (this.DoubleTryParse) {
				StartTryParseLibrary("Double", "double", "");
				WriteLine("*result = strtod(str, &end);");
				WriteLine("return *end == '\\0' && errno == 0;");
				CloseBlock();
			}
			if (this.StringAssign) {
				WriteNewLine();
				WriteLine("static void FuString_Assign(char **str, char *value)");
				OpenBlock();
				WriteLine("free(*str);");
				WriteLine("*str = value;");
				CloseBlock();
			}
			if (this.StringSubstring) {
				WriteNewLine();
				WriteLine("static char *FuString_Substring(const char *str, size_t len)");
				OpenBlock();
				WriteLine("char *p = (char *) malloc(len + 1);");
				WriteLine("memcpy(p, str, len);");
				WriteLine("p[len] = '\\0';");
				WriteLine("return p;");
				CloseBlock();
			}
			if (this.StringAppend) {
				WriteNewLine();
				WriteLine("static void FuString_AppendSubstring(char **str, const char *suffix, size_t suffixLen)");
				OpenBlock();
				WriteLine("if (suffixLen == 0)");
				WriteLine("\treturn;");
				WriteLine("size_t prefixLen = *str == NULL ? 0 : strlen(*str);");
				WriteLine("*str = realloc(*str, prefixLen + suffixLen + 1);");
				WriteLine("memcpy(*str + prefixLen, suffix, suffixLen);");
				WriteLine("(*str)[prefixLen + suffixLen] = '\\0';");
				CloseBlock();
				WriteNewLine();
				WriteLine("static void FuString_Append(char **str, const char *suffix)");
				OpenBlock();
				WriteLine("FuString_AppendSubstring(str, suffix, strlen(suffix));");
				CloseBlock();
			}
			if (this.StringIndexOf) {
				WriteNewLine();
				WriteLine("static ptrdiff_t FuString_IndexOf(const char *str, const char *needle, size_t startIndex)");
				OpenBlock();
				WriteLine("const char *p = strstr(str + startIndex, needle);");
				WriteLine("return p == NULL ? -1 : p - str;");
				CloseBlock();
			}
			if (this.StringLastIndexOf) {
				WriteNewLine();
				WriteLine("static ptrdiff_t FuString_LastIndexOf(const char *str, const char *needle)");
				OpenBlock();
				WriteLine("if (needle[0] == '\\0')");
				WriteLine("\treturn (ptrdiff_t) strlen(str);");
				WriteLine("ptrdiff_t result = -1;");
				WriteLine("const char *p = strstr(str, needle);");
				Write("while (p != NULL) ");
				OpenBlock();
				WriteLine("result = p - str;");
				WriteLine("p = strstr(p + 1, needle);");
				CloseBlock();
				WriteLine("return result;");
				CloseBlock();
			}
			if (this.StringEndsWith) {
				WriteNewLine();
				WriteLine("static bool FuString_EndsWith(const char *str, const char *suffix)");
				OpenBlock();
				WriteLine("size_t strLen = strlen(str);");
				WriteLine("size_t suffixLen = strlen(suffix);");
				WriteLine("return strLen >= suffixLen && memcmp(str + strLen - suffixLen, suffix, suffixLen) == 0;");
				CloseBlock();
			}
			if (this.StringReplace) {
				WriteNewLine();
				WriteLine("static char *FuString_Replace(const char *s, const char *oldValue, const char *newValue)");
				OpenBlock();
				Write("for (char *result = NULL;;) ");
				OpenBlock();
				WriteLine("const char *p = strstr(s, oldValue);");
				WriteLine("if (p == NULL) {");
				WriteLine("\tFuString_Append(&result, s);");
				WriteLine("\treturn result == NULL ? strdup(\"\") : result;");
				WriteCharLine('}');
				WriteLine("FuString_AppendSubstring(&result, s, p - s);");
				WriteLine("FuString_Append(&result, newValue);");
				WriteLine("s = p + strlen(oldValue);");
				CloseBlock();
				CloseBlock();
			}
			if (this.StringFormat) {
				WriteNewLine();
				WriteLine("static char *FuString_Format(const char *format, ...)");
				OpenBlock();
				WriteLine("va_list args;");
				WriteLine("va_start(args, format);");
				WriteLine("size_t len = vsnprintf(NULL, 0, format, args) + 1;");
				WriteLine("va_end(args);");
				WriteLine("va_start(args, format);");
				WriteLine("char *str = (char *) malloc(len);");
				WriteLine("vsnprintf(str, len, format, args);");
				WriteLine("va_end(args);");
				WriteLine("return str;");
				CloseBlock();
			}
			if (this.TextWriterWriteCodePoint) {
				WriteNewLine();
				WriteLine("static void FuTextWriter_WriteCodePoint(FILE *f, int c)");
				OpenBlock();
				WriteLine("char buf[6];");
				WriteLine("int len = g_unichar_to_utf8(c, buf);");
				WriteLine("fwrite(buf, 1, len, f);");
				CloseBlock();
			}
			if (this.ConsoleReadLine) {
				WriteNewLine();
				WriteLine("static char *FuConsole_ReadLine(void)");
				OpenBlock();
				WriteLine("char *result = NULL;");
				WriteLine("size_t len = 0;");
				Write("for (size_t capacity = 0;;) ");
				OpenBlock();
				WriteLine("int c = getchar();");
				WriteLine("if (c == EOF)");
				WriteLine("\tbreak;");
				Write("if (len + 1 >= capacity) ");
				OpenBlock();
				WriteLine("capacity = capacity == 0 ? 16 : capacity << 1;");
				WriteLine("result = realloc(result, capacity);");
				WriteLine("if (result == NULL)");
				WriteLine("\tbreak;");
				CloseBlock();
				WriteLine("if (c == '\\n')");
				WriteLine("\tbreak;");
				WriteLine("result[len++] = (char) c;");
				CloseBlock();
				WriteLine("if (result != NULL)");
				WriteLine("\tresult[len] = '\\0';");
				WriteLine("return result;");
				CloseBlock();
			}
			if (this.MatchFind) {
				WriteNewLine();
				WriteLine("static bool FuMatch_Find(GMatchInfo **match_info, const char *input, const char *pattern, GRegexCompileFlags options)");
				OpenBlock();
				WriteLine("GRegex *regex = g_regex_new(pattern, options, 0, NULL);");
				WriteLine("bool result = g_regex_match(regex, input, 0, match_info);");
				WriteLine("g_regex_unref(regex);");
				WriteLine("return result;");
				CloseBlock();
			}
			if (this.MatchPos) {
				WriteNewLine();
				WriteLine("static int FuMatch_GetPos(const GMatchInfo *match_info, int which)");
				OpenBlock();
				WriteLine("int start;");
				WriteLine("int end;");
				WriteLine("g_match_info_fetch_pos(match_info, 0, &start, &end);");
				WriteLine("switch (which) {");
				WriteLine("case 0:");
				WriteLine("\treturn start;");
				WriteLine("case 1:");
				WriteLine("\treturn end;");
				WriteLine("default:");
				WriteLine("\treturn end - start;");
				WriteCharLine('}');
				CloseBlock();
			}
			if (this.PtrConstruct) {
				WriteNewLine();
				WriteLine("static void FuPtr_Construct(void **ptr)");
				OpenBlock();
				WriteLine("*ptr = NULL;");
				CloseBlock();
			}
			if (this.SharedMake || this.SharedAddRef || this.SharedRelease) {
				WriteNewLine();
				WriteLine("typedef void (*FuMethodPtr)(void *);");
				WriteLine("typedef struct {");
				this.Indent++;
				WriteLine("size_t count;");
				WriteLine("size_t unitSize;");
				WriteLine("size_t refCount;");
				WriteLine("FuMethodPtr destructor;");
				this.Indent--;
				WriteLine("} FuShared;");
			}
			if (this.SharedMake) {
				WriteNewLine();
				WriteLine("static void *FuShared_Make(size_t count, size_t unitSize, FuMethodPtr constructor, FuMethodPtr destructor)");
				OpenBlock();
				WriteLine("FuShared *self = (FuShared *) malloc(sizeof(FuShared) + count * unitSize);");
				WriteLine("self->count = count;");
				WriteLine("self->unitSize = unitSize;");
				WriteLine("self->refCount = 1;");
				WriteLine("self->destructor = destructor;");
				Write("if (constructor != NULL) ");
				OpenBlock();
				WriteLine("for (size_t i = 0; i < count; i++)");
				WriteLine("\tconstructor((char *) (self + 1) + i * unitSize);");
				CloseBlock();
				WriteLine("return self + 1;");
				CloseBlock();
			}
			if (this.SharedAddRef) {
				WriteNewLine();
				WriteLine("static void *FuShared_AddRef(void *ptr)");
				OpenBlock();
				WriteLine("if (ptr != NULL)");
				WriteLine("\t((FuShared *) ptr)[-1].refCount++;");
				WriteLine("return ptr;");
				CloseBlock();
			}
			if (this.SharedRelease || this.SharedAssign) {
				WriteNewLine();
				WriteLine("static void FuShared_Release(void *ptr)");
				OpenBlock();
				WriteLine("if (ptr == NULL)");
				WriteLine("\treturn;");
				WriteLine("FuShared *self = (FuShared *) ptr - 1;");
				WriteLine("if (--self->refCount != 0)");
				WriteLine("\treturn;");
				Write("if (self->destructor != NULL) ");
				OpenBlock();
				WriteLine("for (size_t i = self->count; i > 0;)");
				WriteLine("\tself->destructor((char *) ptr + --i * self->unitSize);");
				CloseBlock();
				WriteLine("free(self);");
				CloseBlock();
			}
			if (this.SharedAssign) {
				WriteNewLine();
				WriteLine("static void FuShared_Assign(void **ptr, void *value)");
				OpenBlock();
				WriteLine("FuShared_Release(*ptr);");
				WriteLine("*ptr = value;");
				CloseBlock();
			}
			foreach (FuId id in this.ListFrees) {
				WriteNewLine();
				Write("static void ");
				WriteListFreeName(id);
				WriteLine("(void *ptr)");
				OpenBlock();
				switch (id) {
				case FuId.None:
					Write("FuShared_Release(*(void **)");
					break;
				case FuId.StringClass:
					Write("free(*(char **)");
					break;
				case FuId.ListClass:
					Write("g_array_unref(*(GArray **)");
					break;
				case FuId.QueueClass:
					Write("g_queue_clear((GQueue *)");
					break;
				case FuId.DictionaryClass:
					Write("g_hash_table_unref(*(GHashTable **)");
					break;
				case FuId.SortedDictionaryClass:
					Write("g_tree_unref(*(GTree **)");
					break;
				case FuId.RegexClass:
					Write("g_regex_unref(*(GRegex **)");
					break;
				case FuId.MatchClass:
					Write("g_match_info_unref(*(GMatchInfo **)");
					break;
				default:
					throw new NotImplementedException();
				}
				WriteLine(" ptr);");
				CloseBlock();
			}
			if (this.TreeCompareInteger) {
				WriteNewLine();
				Write("static int FuTree_CompareInteger(gconstpointer pa, gconstpointer pb, gpointer user_data)");
				OpenBlock();
				WriteLine("gintptr a = (gintptr) pa;");
				WriteLine("gintptr b = (gintptr) pb;");
				WriteLine("return (a > b) - (a < b);");
				CloseBlock();
			}
			if (this.TreeCompareString) {
				WriteNewLine();
				Write("static int FuTree_CompareString(gconstpointer a, gconstpointer b, gpointer user_data)");
				OpenBlock();
				WriteLine("return strcmp((const char *) a, (const char *) b);");
				CloseBlock();
			}
			foreach (FuId typeId in this.Compares) {
				WriteNewLine();
				Write("static int FuCompare_");
				WriteNumericType(typeId);
				WriteLine("(const void *pa, const void *pb)");
				OpenBlock();
				WriteNumericType(typeId);
				Write(" a = *(const ");
				WriteNumericType(typeId);
				WriteLine(" *) pa;");
				WriteNumericType(typeId);
				Write(" b = *(const ");
				WriteNumericType(typeId);
				WriteLine(" *) pb;");
				switch (typeId) {
				case FuId.SByteRange:
				case FuId.ByteRange:
				case FuId.ShortRange:
				case FuId.UShortRange:
					WriteLine("return a - b;");
					break;
				default:
					WriteLine("return (a > b) - (a < b);");
					break;
				}
				CloseBlock();
			}
			foreach (FuId typeId in this.Contains) {
				WriteNewLine();
				Write("static bool FuArray_Contains_");
				if (typeId == FuId.None)
					Write("object(const void * const *a, size_t len, const void *");
				else if (typeId == FuId.StringPtrType)
					Write("string(const char * const *a, size_t len, const char *");
				else {
					WriteNumericType(typeId);
					Write("(const ");
					WriteNumericType(typeId);
					Write(" *a, size_t len, ");
					WriteNumericType(typeId);
				}
				WriteLine(" value)");
				OpenBlock();
				WriteLine("for (size_t i = 0; i < len; i++)");
				if (typeId == FuId.StringPtrType)
					WriteLine("\tif (strcmp(a[i], value) == 0)");
				else
					WriteLine("\tif (a[i] == value)");
				WriteLine("\t\treturn true;");
				WriteLine("return false;");
				CloseBlock();
			}
			if (this.DateTimeOffsetUtcNowToUnixTimeMilliseconds) {
				WriteNewLine();
				WriteLine("static int64_t FuDateTimeOffset_UtcNow_ToUnixTimeMilliseconds()");
				OpenBlock();
				WriteLine("struct timeval tv;");
				WriteLine("gettimeofday(&tv, NULL);");
				WriteLine("return (int64_t) tv.tv_sec * 1000 + tv.tv_usec / 1000;");
				CloseBlock();
			}
			if (this.HasJsonElement) {
				foreach (FuClass klass in program.System.JsonClasses)
					WriteTypedef(klass);
				foreach (FuClass klass in program.System.JsonClasses)
					WriteClassInternal(klass);
				foreach (FuClass klass in program.System.JsonClasses)
					WriteClassCode(klass);
			}
		}

		protected void WriteResources(SortedDictionary<string, List<byte>> resources)
		{
			if (resources.Count == 0)
				return;
			WriteNewLine();
			foreach ((string name, List<byte> content) in resources) {
				Write("static const ");
				WriteNumericType(FuId.ByteRange);
				WriteChar(' ');
				WriteResource(name, -1);
				WriteChar('[');
				VisitLiteralLong(content.Count, FuPriority.Argument);
				WriteLine("] = {");
				WriteChar('\t');
				WriteBytes(content);
				WriteLine(" };");
			}
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.Namespace = namespace_;
			this.WrittenTypes.Clear();
			this.InHeaderFile = true;
			OpenStringWriter();
			foreach (FuClass klass in program.Classes) {
				if (!klass.IsPublic)
					continue;
				for (FuSymbol? member = klass.First; member != null; member = member!.Next) {
					if (member is FuField field && field.Visibility == FuVisibility.Public) {
						WriteClass(klass, program);
						break;
					}
				}
			}
			foreach (FuClass klass in program.Classes) {
				WriteNewDelete(klass, false);
				WriteSignatures(klass, true);
			}
			CreateHeaderFile(outputFile, ".h");
			WriteLine("#ifdef __cplusplus");
			WriteLine("extern \"C\" {");
			WriteLine("#endif");
			WriteTypedefs(program, true);
			CloseStringWriter();
			WriteNewLine();
			WriteLine("#ifdef __cplusplus");
			WriteCharLine('}');
			WriteLine("#endif");
			CloseFile();
			this.InHeaderFile = false;
			this.IntFunctions.Clear();
			this.NIntFunctions.Clear();
			this.LongFunctions.Clear();
			this.FloatTryParse = false;
			this.DoubleTryParse = false;
			this.StringAssign = false;
			this.StringSubstring = false;
			this.StringAppend = false;
			this.StringIndexOf = false;
			this.StringLastIndexOf = false;
			this.StringEndsWith = false;
			this.StringReplace = false;
			this.StringFormat = false;
			this.TextWriterWriteCodePoint = false;
			this.ConsoleReadLine = false;
			this.MatchFind = false;
			this.MatchPos = false;
			this.PtrConstruct = false;
			this.SharedMake = false;
			this.SharedAddRef = false;
			this.SharedRelease = false;
			this.SharedAssign = false;
			this.ListFrees.Clear();
			this.TreeCompareInteger = false;
			this.TreeCompareString = false;
			this.DateTimeOffsetUtcNowToUnixTimeMilliseconds = false;
			this.HasJsonElement = false;
			this.Compares.Clear();
			this.Contains.Clear();
			OpenStringWriter();
			foreach (FuClass klass in program.Classes)
				WriteClass(klass, program);
			WriteResources(program.Resources);
			foreach (FuClass klass in program.Classes)
				WriteClassCode(klass);
			Include("stdlib.h");
			CreateImplementationFile(program, outputFile, ".h");
			WriteLibrary(program);
			WriteRegexOptionsEnum(program);
			WriteTypedefs(program, false);
			CloseStringWriter();
			CloseFile();
		}
	}

	public class GenCl : GenC
	{

		bool StringLength;

		bool StringEquals;

		bool StringStartsWith;

		bool BytesEqualsString;

		protected override string GetTargetName() => "OpenCL C";

		protected override void IncludeStdBool()
		{
		}

		protected override void IncludeMath()
		{
		}

		protected override void WriteNumericType(FuId id)
		{
			switch (id) {
			case FuId.SByteRange:
				Write("char");
				break;
			case FuId.ByteRange:
				Write("uchar");
				break;
			case FuId.ShortRange:
				Write("short");
				break;
			case FuId.UShortRange:
				Write("ushort");
				break;
			case FuId.IntType:
				Write("int");
				break;
			case FuId.NIntType:
				Write("ptrdiff_t");
				break;
			case FuId.LongType:
				Write("long");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteStringPtrType()
		{
			Write("constant char *");
		}

		protected override void WriteClassType(FuClassType klass, bool space)
		{
			switch (klass.Class.Id) {
			case FuId.None:
				if (klass is FuDynamicPtrType)
					NotSupported(klass, "Dynamic reference");
				else
					base.WriteClassType(klass, space);
				break;
			case FuId.StringClass:
				if (klass.Id == FuId.StringStorageType)
					NotSupported(klass, "string()");
				else
					WriteStringPtrType();
				break;
			default:
				NotSupported(klass, klass.Class.Name);
				break;
			}
		}

		protected override void WritePrintfLongPrefix()
		{
			WriteChar('l');
		}

		protected override void WriteInterpolatedStringArgBase(FuExpr expr)
		{
			expr.Accept(this, FuPriority.Argument);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			NotSupported(expr, "Interpolated strings");
		}

		protected override void WriteCamelCaseNotKeyword(string name)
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
				WriteCamelCase(name);
				WriteChar('_');
				break;
			default:
				base.WriteCamelCaseNotKeyword(name);
				break;
			}
		}

		protected override string GetConst(FuArrayStorageType array) => array.PtrTaken ? "const " : "constant ";

		protected override void WriteSubstringEqual(FuCallExpr call, string literal, FuPriority parent, bool not)
		{
			if (not)
				WriteChar('!');
			if (IsUTF8GetString(call)) {
				this.BytesEqualsString = true;
				Write("FuBytes_Equals(");
				WriteArrayPtrAdd(call.Arguments[0], call.Arguments[1]);
			}
			else {
				this.StringStartsWith = true;
				Write("FuString_StartsWith(");
				WriteArrayPtrAdd(call.Method.Left!, call.Arguments[0]);
			}
			Write(", ");
			VisitLiteralString(literal);
			WriteChar(')');
		}

		protected override void WriteEqualStringInternal(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			this.StringEquals = true;
			if (not)
				WriteChar('!');
			Write("FuString_Equals");
			WriteStrCmpArguments(left, right);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			this.StringLength = true;
			WriteCall("strlen", expr);
		}

		void WriteConsoleWrite(List<FuExpr> args, bool newLine)
		{
			Write("printf(");
			if (args.Count == 0)
				Write("\"\\n\")");
			else if (args[0] is FuInterpolatedString interpolated)
				WritePrintf(interpolated, newLine);
			else
				WritePrintfNotInterpolated(args, newLine);
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
				WriteCCall(obj, method, args);
				break;
			case FuId.EnumFromInt:
				WriteStaticCast(type, args[0]);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				obj!.Accept(this, parent);
				break;
			case FuId.StringStartsWith:
				int c = GetOneAscii(args[0]);
				if (c >= 0) {
					if (parent > FuPriority.Equality)
						WriteChar('(');
					WritePostfix(obj!, "[0] == ");
					VisitLiteralChar(c);
					if (parent > FuPriority.Equality)
						WriteChar(')');
				}
				else {
					this.StringStartsWith = true;
					WriteCall("FuString_StartsWith", obj!, args[0]);
				}
				break;
			case FuId.StringSubstring:
				if (args.Count == 1)
					WriteStringSubstringStart(obj!, args, parent);
				else
					NotSupported(obj!, "Substring");
				break;
			case FuId.ArrayCopyTo:
				Write("for (size_t _i = 0; _i < ");
				args[3].Accept(this, FuPriority.Rel);
				WriteLine("; _i++)");
				WriteChar('\t');
				args[1].Accept(this, FuPriority.Primary);
				WriteChar('[');
				StartAdd(args[2]);
				Write("_i] = ");
				obj!.Accept(this, FuPriority.Primary);
				WriteChar('[');
				StartAdd(args[0]);
				Write("_i]");
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				WriteArrayFill(obj!, args);
				break;
			case FuId.ConsoleWrite:
				WriteConsoleWrite(args, false);
				break;
			case FuId.ConsoleWriteLine:
				WriteConsoleWrite(args, true);
				break;
			case FuId.BitConverterInt32BitsToSingle:
				WriteCall("as_float", args[0]);
				break;
			case FuId.BitConverterInt64BitsToDouble:
				WriteCall("as_double", args[0]);
				break;
			case FuId.BitConverterSingleToInt32Bits:
				WriteCall("as_int", args[0]);
				break;
			case FuId.BitConverterDoubleToInt64Bits:
				WriteCall("as_long", args[0]);
				break;
			case FuId.UTF8GetByteCount:
				WriteStringLength(args[0]);
				break;
			case FuId.UTF8GetBytesCopy:
				Write("for (size_t _i = 0; ");
				args[0].Accept(this, FuPriority.Primary);
				WriteLine("[_i] != '\\0'; _i++)");
				WriteChar('\t');
				args[1].Accept(this, FuPriority.Primary);
				WriteChar('[');
				StartAdd(args[2]);
				Write("_i] = ");
				WritePostfix(args[0], "[_i]");
				break;
			case FuId.MathMethod:
			case FuId.MathClamp:
			case FuId.MathIsFinite:
			case FuId.MathIsNaN:
			case FuId.MathLog2:
			case FuId.MathRound:
			case FuId.MathSqrt:
				WriteMathFloating(type, method, args);
				break;
			case FuId.MathAbs:
				if (args[0].Type is FuFloatingType)
					WriteChar('f');
				WriteCall("abs", args[0]);
				break;
			case FuId.MathCeiling:
				WriteCall("ceil", args[0]);
				break;
			case FuId.MathFusedMultiplyAdd:
				WriteCall("fma", args[0], args[1], args[2]);
				break;
			case FuId.MathIsInfinity:
				WriteCall("isinf", args[0]);
				break;
			case FuId.MathMax:
			case FuId.MathMin:
				if (args[0].Type is FuFloatingType || args[1].Type is FuFloatingType)
					WriteChar('f');
				WriteCall(method.Id == FuId.MathMax ? "max" : "min", args[0], args[1]);
				break;
			case FuId.MathTruncate:
				WriteCall("trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteAssert(FuAssert statement)
		{
		}

		protected override void WriteSwitchCaseBody(List<FuStatement> statements)
		{
			if (statements.TrueForAll(statement => statement is FuAssert))
				WriteCharLine(';');
			else
				base.WriteSwitchCaseBody(statements);
		}

		void WriteLibrary()
		{
			if (this.StringLength) {
				WriteNewLine();
				WriteLine("static ptrdiff_t strlen(constant char *str)");
				OpenBlock();
				WriteLine("ptrdiff_t len = 0;");
				WriteLine("while (str[len] != '\\0')");
				WriteLine("\tlen++;");
				WriteLine("return len;");
				CloseBlock();
			}
			if (this.StringEquals) {
				WriteNewLine();
				WriteLine("static bool FuString_Equals(constant char *str1, constant char *str2)");
				OpenBlock();
				WriteLine("for (size_t i = 0; str1[i] == str2[i]; i++) {");
				WriteLine("\tif (str1[i] == '\\0')");
				WriteLine("\t\treturn true;");
				WriteCharLine('}');
				WriteLine("return false;");
				CloseBlock();
			}
			if (this.StringStartsWith) {
				WriteNewLine();
				WriteLine("static bool FuString_StartsWith(constant char *str1, constant char *str2)");
				OpenBlock();
				WriteLine("for (int i = 0; str2[i] != '\\0'; i++) {");
				WriteLine("\tif (str1[i] != str2[i])");
				WriteLine("\t\treturn false;");
				WriteCharLine('}');
				WriteLine("return true;");
				CloseBlock();
			}
			if (this.BytesEqualsString) {
				WriteNewLine();
				WriteLine("static bool FuBytes_Equals(const uchar *mem, constant char *str)");
				OpenBlock();
				WriteLine("for (size_t i = 0; str[i] != '\\0'; i++) {");
				WriteLine("\tif (mem[i] != str[i])");
				WriteLine("\t\treturn false;");
				WriteCharLine('}');
				WriteLine("return true;");
				CloseBlock();
			}
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.Namespace = namespace_;
			this.WrittenTypes.Clear();
			this.StringLength = false;
			this.StringEquals = false;
			this.StringStartsWith = false;
			this.BytesEqualsString = false;
			OpenStringWriter();
			foreach (FuClass klass in program.Classes) {
				this.CurrentClass = klass;
				WriteConstructor(klass);
				WriteDestructor(klass);
				WriteMethods(klass);
			}
			CreateFile(null, outputFile);
			WriteTopLevelNatives(program);
			WriteRegexOptionsEnum(program);
			WriteTypedefs(program, true);
			foreach (FuClass klass in program.Classes)
				WriteSignatures(klass, true);
			WriteTypedefs(program, false);
			foreach (FuClass klass in program.Classes)
				WriteClass(klass, program);
			WriteResources(program.Resources);
			WriteLibrary();
			CloseStringWriter();
			CloseFile();
		}
	}

	public class GenCpp : GenCCpp
	{

		bool HasPriorityQueue;

		bool UsingStringViewLiterals;

		bool HasEnumFlags;

		bool NumberTryParse;

		bool StringReplace;

		bool StringToLower;

		bool StringToUpper;

		protected override string GetTargetName() => "C++";

		protected override void IncludeStdInt()
		{
			Include("cstdint");
		}

		protected override void IncludeStdDef()
		{
			Include("cstddef");
		}

		protected override void IncludeAssert()
		{
			Include("cassert");
		}

		protected override void IncludeMath()
		{
			Include("cmath");
		}

		internal override void VisitLiteralNull()
		{
			Write("nullptr");
		}

		void StartMethodCall(FuExpr obj)
		{
			obj.Accept(this, FuPriority.Primary);
			WriteMemberOp(obj, null);
		}

		void WriteToString(FuExpr expr, FuPriority parent)
		{
			if (expr.Type is FuClassType klass && klass.Class.Id != FuId.StringClass) {
				StartMethodCall(expr);
				Write("toString()");
			}
			else
				expr.Accept(this, parent);
		}

		protected override void WriteInterpolatedStringArg(FuInterpolatedPart part)
		{
			WriteToString(part.Argument, FuPriority.Argument);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			Include("format");
			Write("std::format(\"");
			foreach (FuInterpolatedPart part in expr.Parts) {
				WriteDoublingBraces(part.Prefix);
				WriteChar('{');
				WritePyFormat(part);
			}
			WriteDoublingBraces(expr.Suffix);
			WriteChar('"');
			WriteInterpolatedStringArgs(expr);
			WriteChar(')');
		}

		void WriteCamelCaseNotKeyword(string name)
		{
			WriteCamelCase(name);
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
				WriteChar('_');
				break;
			default:
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType:
				Write(symbol.Name);
				break;
			case FuVar:
			case FuMember:
				WriteCamelCaseNotKeyword(symbol.Name);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol is FuField)
				Write("this->");
			WriteName(symbol);
		}

		void WriteSharedUnique(string prefix, bool unique, string suffix)
		{
			Include("memory");
			Write(prefix);
			Write(unique ? "unique" : "shared");
			Write(suffix);
		}

		void WriteCollectionType(FuClassType klass)
		{
			FuType elementType = klass.TypeArg0!;
			string cppType;
			switch (klass.Class.Id) {
			case FuId.ArrayStorageClass:
				cppType = "array";
				break;
			case FuId.ListClass:
				cppType = "vector";
				break;
			case FuId.QueueClass:
				cppType = "queue";
				break;
			case FuId.StackClass:
				cppType = "stack";
				break;
			case FuId.PriorityQueueClass:
				this.HasPriorityQueue = true;
				Include("queue");
				Write("std::priority_queue<FuPriorityQueueEntry<");
				WriteType(elementType, false);
				Write(", ");
				WriteType(klass.TypeArg1!, false);
				Write(">>");
				return;
			case FuId.HashSetClass:
				cppType = "unordered_set";
				break;
			case FuId.SortedSetClass:
				cppType = "set";
				break;
			case FuId.DictionaryClass:
				cppType = "unordered_map";
				break;
			case FuId.SortedDictionaryClass:
				cppType = "map";
				break;
			default:
				NotSupported(klass, klass.Class.Name);
				return;
			}
			Include(cppType);
			Write("std::");
			Write(cppType);
			WriteChar('<');
			WriteType(elementType, false);
			if (klass is FuArrayStorageType arrayStorage) {
				Write(", ");
				VisitLiteralLong(arrayStorage.Length, FuPriority.Argument);
			}
			else if (klass.Class.TypeParameterCount == 2) {
				Write(", ");
				WriteType(klass.GetValueType(), false);
			}
			WriteChar('>');
		}

		void WriteClassType(FuClassType klass)
		{
			if (!(klass is FuReadWriteClassType))
				Write("const ");
			if (klass.Class.TypeParameterCount == 0) {
				switch (klass.Class.Id) {
				case FuId.ExceptionClass:
					WriteExceptionClass(klass.Class);
					break;
				case FuId.TextWriterClass:
					Include("iostream");
					Write("std::ostream");
					break;
				case FuId.StringWriterClass:
					Include("sstream");
					Write("std::ostringstream");
					break;
				case FuId.RegexClass:
					Include("regex");
					Write("std::regex");
					break;
				case FuId.MatchClass:
					Include("regex");
					Write("std::cmatch");
					break;
				case FuId.JsonElementClass:
					this.HasJsonElement = true;
					Write("JsonElement");
					break;
				case FuId.LockClass:
					Include("mutex");
					Write("std::recursive_mutex");
					break;
				default:
					Write(klass.Class.Name);
					break;
				}
			}
			else
				WriteCollectionType(klass);
		}

		protected override void WriteType(FuType type, bool promote)
		{
			switch (type) {
			case FuIntegerType:
				WriteNumericType(GetTypeId(type, promote));
				break;
			case FuStringStorageType:
				Include("string");
				Write("std::string");
				break;
			case FuStringType:
				Include("string_view");
				Write("std::string_view");
				break;
			case FuDynamicPtrType dynamic:
				switch (dynamic.Class.Id) {
				case FuId.RegexClass:
					Include("regex");
					Write("std::regex");
					break;
				case FuId.ArrayPtrClass:
					WriteSharedUnique("std::", dynamic.Unique, "_ptr<");
					WriteType(dynamic.GetElementType(), false);
					Write("[]>");
					break;
				default:
					WriteSharedUnique("std::", dynamic.Unique, "_ptr<");
					WriteClassType(dynamic);
					WriteChar('>');
					break;
				}
				break;
			case FuClassType klass:
				if (klass.Class.Id == FuId.ArrayPtrClass) {
					WriteType(klass.GetElementType(), false);
					if (!(klass is FuReadWriteClassType))
						Write(" const");
				}
				else
					WriteClassType(klass);
				if (!(klass is FuStorageType))
					Write(" *");
				break;
			default:
				Write(type.Name);
				break;
			}
		}

		void WriteNewUniqueArray(bool unique, FuType elementType, FuExpr lengthExpr)
		{
			WriteSharedUnique("std::make_", unique, "<");
			WriteType(elementType, false);
			WriteCall("[]>", lengthExpr);
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			WriteNewUniqueArray(false, elementType, lengthExpr);
		}

		void WriteNewUnique(bool unique, FuReadWriteClassType klass)
		{
			WriteSharedUnique("std::make_", unique, "<");
			WriteClassType(klass);
			Write(">()");
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			WriteNewUnique(false, klass);
		}

		protected override void WriteStorageInit(FuNamedValue def)
		{
		}

		protected override void WriteVarInit(FuNamedValue def)
		{
			if (def.Value != null && def.Type!.Id == FuId.StringStorageType) {
				WriteChar('{');
				def.Value!.Accept(this, FuPriority.Argument);
				WriteChar('}');
			}
			else if (def.Type is FuArrayStorageType) {
				switch (def.Value) {
				case null:
					break;
				case FuLiteral literal when literal.IsDefaultValue():
					Write(" {}");
					break;
				default:
					throw new NotImplementedException();
				}
			}
			else
				base.WriteVarInit(def);
		}

		static bool IsSharedPtr(FuExpr expr)
		{
			if (expr.Type is FuDynamicPtrType)
				return true;
			return expr is FuSymbolReference symbol && symbol.Symbol!.Parent is FuForeach loop && loop.Collection.Type!.AsClassType().GetElementType() is FuDynamicPtrType;
		}

		protected override void WriteStaticCast(FuType type, FuExpr expr)
		{
			if (type is FuDynamicPtrType dynamic) {
				Write("std::static_pointer_cast<");
				Write(dynamic.Class.Name);
			}
			else {
				Write("static_cast<");
				WriteType(type, false);
			}
			Write(">(");
			if (expr.Type is FuStorageType) {
				WriteChar('&');
				expr.Accept(this, FuPriority.Primary);
			}
			else if (!(type is FuDynamicPtrType) && IsSharedPtr(expr))
				WritePostfix(expr, ".get()");
			else
				GetStaticCastInner(type, expr).Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		static bool NeedStringPtrData(FuExpr expr)
		{
			if (expr is FuCallExpr call && call.Method.Symbol!.Id == FuId.EnvironmentGetEnvironmentVariable)
				return false;
			return expr.Type!.Id == FuId.StringPtrType;
		}

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if (left != null && NeedStringPtrData(left!) && right.Type!.Id == FuId.NullType) {
				WritePostfix(left!, ".data()");
				Write(GetEqOp(not));
				Write("nullptr");
			}
			else if (left != null && left!.Type!.Id == FuId.NullType && NeedStringPtrData(right)) {
				Write("nullptr");
				Write(GetEqOp(not));
				WritePostfix(right, ".data()");
			}
			else
				base.WriteEqual(left, right, parent, not);
		}

		static bool IsClassPtr(FuType type) => type is FuClassType ptr && !(type is FuStorageType) && ptr.Class.Id != FuId.StringClass && ptr.Class.Id != FuId.ArrayPtrClass;

		static bool IsCppPtr(FuExpr expr)
		{
			if (IsClassPtr(expr.Type!)) {
				if (expr is FuSymbolReference symbol && symbol.Symbol!.Parent is FuForeach loop && (symbol.Symbol == loop.GetVar() ? loop.Collection.Type!.AsClassType().TypeArg0 : loop.Collection.Type!.AsClassType().TypeArg1) is FuStorageType)
					return false;
				return true;
			}
			return false;
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			FuClassType klass = (FuClassType) expr.Left.Type!;
			if (parent != FuPriority.Assign) {
				switch (klass.Class.Id) {
				case FuId.ArrayStorageClass:
					if (klass.Id == FuId.MainArgsType) {
						Include("string_view");
						Write("std::string_view(");
						WriteArgsIndexing(expr.Right!);
						WriteChar(')');
						return;
					}
					break;
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.OrderedDictionaryClass:
					StartMethodCall(expr.Left);
					Write("find(");
					WriteStronglyCoerced(klass.GetKeyType(), expr.Right!);
					Write(")->second");
					return;
				default:
					break;
				}
			}
			if (IsCppPtr(expr.Left)) {
				Write("(*");
				expr.Left.Accept(this, FuPriority.Primary);
				WriteChar(')');
			}
			else
				expr.Left.Accept(this, FuPriority.Primary);
			WriteChar('[');
			switch (klass.Class.Id) {
			case FuId.ArrayPtrClass:
			case FuId.ArrayStorageClass:
			case FuId.ListClass:
				expr.Right!.Accept(this, FuPriority.Argument);
				break;
			default:
				WriteStronglyCoerced(klass.GetKeyType(), expr.Right!);
				break;
			}
			WriteChar(']');
		}

		protected override void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			if (symbol != null && symbol!.Symbol is FuConst)
				Write("::");
			else if (IsCppPtr(left))
				Write("->");
			else
				WriteChar('.');
		}

		protected override void WriteEnumAsInt(FuExpr expr, FuPriority parent)
		{
			WriteCall("static_cast<int>", expr);
		}

		void WriteCollectionObject(FuExpr obj, FuPriority priority)
		{
			if (IsCppPtr(obj)) {
				WriteChar('*');
				obj.Accept(this, FuPriority.Primary);
			}
			else
				obj.Accept(this, priority);
		}

		void WritePop(FuExpr obj, FuPriority parent, int p, string front, string frontSuffix = "")
		{
			if (parent == FuPriority.Statement) {
				StartMethodCall(obj);
				Write("pop()");
			}
			else {
				FuClassType klass = obj.Type!.AsClassType();
				Write("[](");
				WriteCollectionType(klass);
				Write(" &");
				WriteChar(p);
				Write(") { ");
				WriteType(klass.GetElementType(), false);
				WriteChar(' ');
				Write(front);
				Write(" = ");
				WriteChar(p);
				WriteChar('.');
				Write(front);
				Write(frontSuffix);
				Write("(); ");
				WriteChar(p);
				Write(".pop(); return ");
				Write(front);
				Write("; }(");
				WriteCollectionObject(obj, FuPriority.Argument);
				WriteChar(')');
			}
		}

		void WriteBeginEnd(FuExpr obj)
		{
			StartMethodCall(obj);
			Write("begin(), ");
			StartMethodCall(obj);
			Write("end()");
		}

		void WritePtrRange(FuExpr obj, FuExpr index, FuExpr count)
		{
			WriteArrayPtrAdd(obj, index);
			Write(", ");
			WriteArrayPtrAdd(obj, index);
			Write(" + ");
			count.Accept(this, FuPriority.Mul);
		}

		void WriteNotRawStringLiteral(FuExpr obj, FuPriority priority)
		{
			obj.Accept(this, priority);
			if (obj is FuLiteralString) {
				Include("string_view");
				this.UsingStringViewLiterals = true;
				Write("sv");
			}
		}

		void WriteStringMethod(FuExpr obj, string name, FuMethod method, List<FuExpr> args)
		{
			WriteNotRawStringLiteral(obj, FuPriority.Primary);
			WriteChar('.');
			Write(name);
			WriteStringMethodArgs(method, args);
		}

		void WriteAllAnyContains(string function, FuExpr obj, List<FuExpr> args)
		{
			Include("algorithm");
			Write("std::");
			Write(function);
			WriteChar('(');
			WriteBeginEnd(obj);
			Write(", ");
			if (args[0].Type == null)
				args[0].Accept(this, FuPriority.Argument);
			else
				WriteCoerced(obj.Type!.AsClassType().GetElementType(), args[0], FuPriority.Argument);
			WriteChar(')');
		}

		void WriteCollectionMethod(FuExpr obj, string name, List<FuExpr> args)
		{
			StartMethodCall(obj);
			Write(name);
			WriteChar('(');
			WriteCoerced(obj.Type!.AsClassType().GetElementType(), args[0], FuPriority.Argument);
			WriteChar(')');
		}

		void WriteWriteArgument(FuExpr expr)
		{
			Write(" << ");
			if ((expr.IsIndexing() && (expr.Type!.Id == FuId.ByteRange || expr.Type!.Id == FuId.SByteRange)) || expr is FuLiteralChar)
				WriteCall("static_cast<int>", expr);
			else
				WriteToString(expr, FuPriority.Mul);
		}

		void WriteWrite(List<FuExpr> args, bool newLine)
		{
			Include("iostream");
			if (args.Count == 1) {
				if (args[0] is FuInterpolatedString interpolated) {
					bool uppercase = false;
					bool hex = false;
					int flt = 'G';
					bool left = false;
					int precision = 6;
					foreach (FuInterpolatedPart part in interpolated.Parts) {
						if (part.Prefix.Length > 0) {
							Write(" << ");
							VisitLiteralString(part.Prefix);
						}
						switch (part.Format) {
						case 'E':
						case 'G':
						case 'X':
							if (!uppercase) {
								Write(" << std::uppercase");
								uppercase = true;
							}
							break;
						case 'e':
						case 'g':
						case 'x':
							if (uppercase) {
								Write(" << std::nouppercase");
								uppercase = false;
							}
							break;
						default:
							break;
						}
						switch (part.Format) {
						case 'E':
						case 'e':
							if (flt != 'E') {
								Write(" << std::scientific");
								flt = 'E';
							}
							break;
						case 'F':
						case 'f':
							if (flt != 'F') {
								Write(" << std::fixed");
								flt = 'F';
							}
							break;
						case 'X':
						case 'x':
							if (!hex) {
								Write(" << std::hex");
								hex = true;
							}
							break;
						default:
							if (hex) {
								Write(" << std::dec");
								hex = false;
							}
							if (flt != 'G') {
								Write(" << std::defaultfloat");
								flt = 'G';
							}
							break;
						}
						if (part.WidthExpr != null) {
							int w = part.Width;
							if (w < 0) {
								w = -w;
								if (!left) {
									left = true;
									Write(" << std::left");
								}
							}
							else if (left) {
								left = false;
								Write(" << std::right");
							}
							Include("iomanip");
							Write(" << std::setw(");
							VisitLiteralLong(w, FuPriority.Argument);
							WriteChar(')');
						}
						int newPrecision = part.Precision >= 0 ? part.Precision : 6;
						if (newPrecision != precision) {
							precision = newPrecision;
							Include("iomanip");
							Write(" << std::setprecision(");
							VisitLiteralLong(precision, FuPriority.Argument);
							WriteChar(')');
						}
						WriteWriteArgument(part.Argument);
					}
					if (uppercase)
						Write(" << std::nouppercase");
					if (hex)
						Write(" << std::dec");
					if (flt != 'G')
						Write(" << std::defaultfloat");
					if (left)
						Write(" << std::right");
					if (precision != 6)
						Write(" << std::setprecision(6)");
					if (interpolated.Suffix.Length > 0) {
						Write(" << ");
						if (newLine) {
							WriteStringLiteralWithNewLine(interpolated.Suffix);
							return;
						}
						VisitLiteralString(interpolated.Suffix);
					}
				}
				else if (newLine && args[0] is FuLiteralString literal) {
					Write(" << ");
					WriteStringLiteralWithNewLine(literal.Value);
					return;
				}
				else
					WriteWriteArgument(args[0]);
			}
			if (newLine)
				Write(" << '\\n'");
		}

		static bool IsStringPtrNotLiteral(FuExpr expr) => expr.Type!.Id == FuId.StringPtrType && !(expr is FuLiteralString);

		void WriteRegex(List<FuExpr> args, int argIndex)
		{
			Include("regex");
			Write("std::regex(");
			FuExpr pattern = args[argIndex];
			if (IsStringPtrNotLiteral(pattern)) {
				WritePostfix(pattern, ".data(), ");
				WritePostfix(pattern, ".size()");
			}
			else
				pattern.Accept(this, FuPriority.Argument);
			WriteRegexOptions(args, ", std::regex::ECMAScript | ", " | ", "", "std::regex::icase", "std::regex::multiline", "std::regex::NOT_SUPPORTED_singleline");
			WriteChar(')');
		}

		void WriteRegexArgument(FuExpr expr)
		{
			if (expr.Type is FuDynamicPtrType)
				expr.Accept(this, FuPriority.Argument);
			else {
				WriteChar('*');
				expr.Accept(this, FuPriority.Primary);
			}
		}

		void WriteMathClampMaxMin(FuType type, string function, List<FuExpr> args)
		{
			Include("algorithm");
			Write(function);
			WriteChar('(');
			bool first = true;
			foreach (FuExpr arg in args) {
				if (!first)
					Write(", ");
				first = false;
				if (arg.Type == type || (type.Id == FuId.IntType && (arg is FuLiteralLong || IsPromoted(arg))))
					arg.Accept(this, FuPriority.Argument);
				else
					WriteStaticCast(type, arg);
			}
			WriteChar(')');
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.ListClear:
			case FuId.HashSetClear:
			case FuId.SortedSetClear:
			case FuId.DictionaryClear:
			case FuId.SortedDictionaryClear:
			case FuId.TextWriterFlush:
				if (obj != null) {
					if (IsReferenceTo(obj!, FuId.BasePtr)) {
						WriteName(method.Parent!);
						Write("::");
					}
					else {
						obj!.Accept(this, FuPriority.Primary);
						if (method.CallType == FuCallType.Static)
							Write("::");
						else
							WriteMemberOp(obj!, null);
					}
				}
				else if (this.CurrentMethod!.Id == FuId.Main) {
					Write(method.Parent!.Name);
					Write("::");
				}
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				WriteStaticCast(type, args[0]);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				WriteEnumAsInt(obj!, parent);
				break;
			case FuId.IntTryParse:
			case FuId.NIntTryParse:
			case FuId.LongTryParse:
			case FuId.FloatTryParse:
			case FuId.DoubleTryParse:
				Include("charconv");
				Include("string_view");
				this.NumberTryParse = true;
				WriteCall("FuNumber_TryParse", obj!, args[0], args.Count == 2 ? args[1] : null);
				break;
			case FuId.StringContains:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteStringMethod(obj!, "find", method, args);
				Write(" != std::string::npos");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.StringEndsWith:
				WriteStringMethod(obj!, "ends_with", method, args);
				break;
			case FuId.StringIndexOf:
				Write("static_cast<ptrdiff_t>(");
				WriteStringMethod(obj!, "find", method, args);
				WriteChar(')');
				break;
			case FuId.StringLastIndexOf:
				Write("static_cast<ptrdiff_t>(");
				WriteStringMethod(obj!, "rfind", method, args);
				WriteChar(')');
				break;
			case FuId.StringReplace:
				this.StringReplace = true;
				WriteCall("FuString_Replace", obj!, args[0], args[1]);
				break;
			case FuId.StringStartsWith:
				WriteStringMethod(obj!, "starts_with", method, args);
				break;
			case FuId.StringSubstring:
				WriteStringMethod(obj!, "substr", method, args);
				break;
			case FuId.StringToLower:
				this.StringToLower = true;
				WriteCall("FuString_ToLower", obj!);
				break;
			case FuId.StringToUpper:
				this.StringToUpper = true;
				WriteCall("FuString_ToUpper", obj!);
				break;
			case FuId.ArrayBinarySearchAll:
			case FuId.ArrayBinarySearchPart:
				Include("algorithm");
				if (parent > FuPriority.Add)
					WriteChar('(');
				Write("std::lower_bound(");
				if (args.Count == 1)
					WriteBeginEnd(obj!);
				else
					WritePtrRange(obj!, args[1], args[2]);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(") - ");
				WriteArrayPtr(obj!, FuPriority.Mul);
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.ArrayContains:
			case FuId.ListContains:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteAllAnyContains("find", obj!, args);
				Write(" != ");
				StartMethodCall(obj!);
				Write("end()");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				Include("algorithm");
				Write("std::copy_n(");
				WriteArrayPtrAdd(obj!, args[0]);
				Write(", ");
				args[3].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteArrayPtrAdd(args[1], args[2]);
				WriteChar(')');
				break;
			case FuId.ArrayFillAll:
				WriteCollectionMethod(obj!, "fill", args);
				break;
			case FuId.ArrayFillPart:
				Include("algorithm");
				Write("std::fill_n(");
				WriteArrayPtrAdd(obj!, args[1]);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteCoerced(obj!.Type!.AsClassType().GetElementType(), args[0], FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ArraySortAll:
			case FuId.ListSortAll:
				Include("algorithm");
				Write("std::sort(");
				WriteBeginEnd(obj!);
				WriteChar(')');
				break;
			case FuId.ArraySortPart:
			case FuId.ListSortPart:
				Include("algorithm");
				Write("std::sort(");
				WritePtrRange(obj!, args[0], args[1]);
				WriteChar(')');
				break;
			case FuId.ListAdd:
				if (args.Count == 0) {
					StartMethodCall(obj!);
					Write("emplace_back()");
				}
				else if (obj!.Type!.AsClassType().GetElementType().Id == FuId.StringStorageType) {
					StartMethodCall(obj!);
					WriteCall("emplace_back", args[0]);
				}
				else
					WriteCollectionMethod(obj!, "push_back", args);
				break;
			case FuId.ListAddRange:
				StartMethodCall(obj!);
				Write("insert(");
				StartMethodCall(obj!);
				Write("end(), ");
				WriteBeginEnd(args[0]);
				WriteChar(')');
				break;
			case FuId.ListAll:
				WriteAllAnyContains("all_of", obj!, args);
				break;
			case FuId.ListAny:
				Include("algorithm");
				WriteAllAnyContains("any_of", obj!, args);
				break;
			case FuId.ListIndexOf:
				{
					FuClassType klass = obj!.Type!.AsClassType();
					Write("[](const ");
					WriteCollectionType(klass);
					Write(" &v, ");
					WriteType(klass.GetElementType(), false);
					Include("algorithm");
					Write(" value) { auto i = std::find(v.begin(), v.end(), value); return i == v.end() ? -1 : i - v.begin(); }(");
					WriteCollectionObject(obj!, FuPriority.Argument);
					Write(", ");
					WriteCoerced(klass.GetElementType(), args[0], FuPriority.Argument);
					WriteChar(')');
				}
				break;
			case FuId.ListInsert:
				StartMethodCall(obj!);
				if (args.Count == 1) {
					Write("emplace(");
					WriteArrayPtrAdd(obj!, args[0]);
				}
				else if (obj!.Type!.AsClassType().GetElementType().Id == FuId.StringStorageType) {
					Write("emplace(");
					WriteArrayPtrAdd(obj!, args[0]);
					Write(", ");
					args[1].Accept(this, FuPriority.Argument);
				}
				else {
					Write("insert(");
					WriteArrayPtrAdd(obj!, args[0]);
					Write(", ");
					WriteCoerced(obj!.Type!.AsClassType().GetElementType(), args[1], FuPriority.Argument);
				}
				WriteChar(')');
				break;
			case FuId.ListLast:
				StartMethodCall(obj!);
				Write("back()");
				break;
			case FuId.ListRemoveAt:
				StartMethodCall(obj!);
				Write("erase(");
				WriteArrayPtrAdd(obj!, args[0]);
				WriteChar(')');
				break;
			case FuId.ListRemoveRange:
				StartMethodCall(obj!);
				Write("erase(");
				WritePtrRange(obj!, args[0], args[1]);
				WriteChar(')');
				break;
			case FuId.QueueClear:
			case FuId.StackClear:
			case FuId.PriorityQueueClear:
				WriteCollectionObject(obj!, FuPriority.Assign);
				Write(" = {}");
				break;
			case FuId.QueueDequeue:
				WritePop(obj!, parent, 'q', "front");
				break;
			case FuId.QueueEnqueue:
				WriteMethodCall(obj!, "push", args[0]);
				break;
			case FuId.QueuePeek:
				StartMethodCall(obj!);
				Write("front()");
				break;
			case FuId.StackPeek:
				StartMethodCall(obj!);
				Write("top()");
				break;
			case FuId.StackPop:
				WritePop(obj!, parent, 's', "top");
				break;
			case FuId.StackPush:
				WriteCollectionMethod(obj!, "push", args);
				break;
			case FuId.PriorityQueueDequeue:
				WritePop(obj!, parent, 'q', "top", "().get");
				break;
			case FuId.PriorityQueueEnqueue:
				WriteMethodCall(obj!, "emplace", args[0], args[1]);
				break;
			case FuId.PriorityQueuePeek:
				StartMethodCall(obj!);
				Write("top().get()");
				break;
			case FuId.HashSetAdd:
			case FuId.SortedSetAdd:
				WriteCollectionMethod(obj!, obj!.Type!.AsClassType().GetElementType().Id == FuId.StringStorageType && args[0].Type!.Id == FuId.StringPtrType ? "emplace" : "insert", args);
				break;
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
				WriteCollectionMethod(obj!, "contains", args);
				break;
			case FuId.HashSetRemove:
			case FuId.SortedSetRemove:
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryRemove:
				StartMethodCall(obj!);
				Write("erase(");
				WriteStronglyCoerced(obj!.Type!.AsClassType().GetKeyType(), args[0]);
				WriteChar(')');
				break;
			case FuId.DictionaryAdd:
				WriteIndexing(obj!, args[0]);
				break;
			case FuId.DictionaryContainsKey:
			case FuId.SortedDictionaryContainsKey:
				if (parent > FuPriority.And)
					WriteChar('(');
				StartMethodCall(obj!);
				Write("count(");
				WriteStronglyCoerced(obj!.Type!.AsClassType().GetKeyType(), args[0]);
				Write(") != 0");
				if (parent > FuPriority.And)
					WriteChar(')');
				break;
			case FuId.TextWriterWrite:
				WriteCollectionObject(obj!, FuPriority.Shift);
				WriteWrite(args, false);
				break;
			case FuId.TextWriterWriteChar:
				WriteCollectionObject(obj!, FuPriority.Shift);
				Write(" << ");
				if (args[0] is FuLiteralChar literalChar && literalChar.Value < 127)
					args[0].Accept(this, FuPriority.Mul);
				else
					WriteCall("static_cast<char>", args[0]);
				break;
			case FuId.TextWriterWriteCodePoint:
				if (args[0] is FuLiteralChar literalChar2 && literalChar2.Value < 127) {
					WriteCollectionObject(obj!, FuPriority.Shift);
					Write(" << ");
					args[0].Accept(this, FuPriority.Mul);
				}
				else {
					Write("if (");
					args[0].Accept(this, FuPriority.Rel);
					WriteLine(" < 0x80)");
					WriteChar('\t');
					WriteCollectionObject(obj!, FuPriority.Shift);
					Write(" << ");
					WriteCall("static_cast<char>", args[0]);
					WriteCharLine(';');
					Write("else if (");
					args[0].Accept(this, FuPriority.Rel);
					WriteLine(" < 0x800)");
					WriteChar('\t');
					WriteCollectionObject(obj!, FuPriority.Shift);
					Write(" << static_cast<char>(0xc0 | ");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 6) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.And);
					WriteLine(" & 0x3f));");
					Write("else if (");
					args[0].Accept(this, FuPriority.Rel);
					WriteLine(" < 0x10000)");
					WriteChar('\t');
					WriteCollectionObject(obj!, FuPriority.Shift);
					Write(" << static_cast<char>(0xe0 | ");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 12) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 6 & 0x3f)) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.And);
					WriteLine(" & 0x3f));");
					WriteLine("else");
					WriteChar('\t');
					WriteCollectionObject(obj!, FuPriority.Shift);
					Write(" << static_cast<char>(0xf0 | ");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 18) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 12 & 0x3f)) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.Shift);
					Write(" >> 6 & 0x3f)) << static_cast<char>(0x80 | (");
					args[0].Accept(this, FuPriority.And);
					Write(" & 0x3f))");
				}
				break;
			case FuId.TextWriterWriteLine:
				WriteCollectionObject(obj!, FuPriority.Shift);
				WriteWrite(args, true);
				break;
			case FuId.StringWriterClear:
				Include("string");
				StartMethodCall(obj!);
				Write("str(std::string())");
				break;
			case FuId.ConsoleReadLine:
				Include("iostream");
				Include("string");
				Write("[] { std::string s; std::getline(std::cin, s); return s; }()");
				break;
			case FuId.ConsoleWrite:
				Write("std::cout");
				WriteWrite(args, false);
				break;
			case FuId.ConsoleWriteLine:
				Write("std::cout");
				WriteWrite(args, true);
				break;
			case FuId.StringWriterToString:
				StartMethodCall(obj!);
				Write("view()");
				break;
			case FuId.BitConverterInt32BitsToSingle:
			case FuId.BitConverterInt64BitsToDouble:
			case FuId.BitConverterSingleToInt32Bits:
			case FuId.BitConverterDoubleToInt64Bits:
				Include("bit");
				Write("std::bit_cast<");
				WriteType(type, false);
				Write(">(");
				args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.UTF8GetByteCount:
				if (args[0] is FuLiteral) {
					if (parent > FuPriority.Add)
						WriteChar('(');
					Write("sizeof(");
					args[0].Accept(this, FuPriority.Argument);
					Write(") - 1");
					if (parent > FuPriority.Add)
						WriteChar(')');
				}
				else
					WriteStringLength(args[0]);
				break;
			case FuId.UTF8GetBytesAlloc:
				IncludeStdInt();
				Write("reinterpret_cast<const uint8_t *>(");
				if (args[0] is FuLiteral)
					args[0].Accept(this, FuPriority.Primary);
				else
					WritePostfix(args[0], ".data()");
				WriteChar(')');
				break;
			case FuId.UTF8GetBytesCopy:
				if (args[0] is FuLiteral) {
					Include("algorithm");
					Write("std::copy_n(");
					args[0].Accept(this, FuPriority.Argument);
					Write(", sizeof(");
					args[0].Accept(this, FuPriority.Argument);
					Write(") - 1, ");
					WriteArrayPtrAdd(args[1], args[2]);
					WriteChar(')');
				}
				else {
					WritePostfix(args[0], ".copy(reinterpret_cast<char *>(");
					WriteArrayPtrAdd(args[1], args[2]);
					Write("), ");
					WritePostfix(args[0], ".size())");
				}
				break;
			case FuId.UTF8GetString:
				Include("string_view");
				Write("std::string_view(reinterpret_cast<const char *>(");
				WriteArrayPtrAdd(args[0], args[1]);
				Write("), ");
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				Include("cstdlib");
				Write("std::getenv(");
				if (args[0].Type!.Id == FuId.StringStorageType)
					WritePostfix(args[0], ".c_str()");
				else if (args[0] is FuLiteralString)
					args[0].Accept(this, FuPriority.Argument);
				else {
					Include("string");
					Write("std::string(");
					args[0].Accept(this, FuPriority.Argument);
					Write(").c_str()");
				}
				WriteChar(')');
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Include("chrono");
				if (parent > FuPriority.Mul)
					WriteChar('(');
				Write("std::chrono::system_clock::now().time_since_epoch() / std::chrono::milliseconds(1)");
				if (parent > FuPriority.Mul)
					WriteChar(')');
				break;
			case FuId.RegexCompile:
				WriteRegex(args, 0);
				break;
			case FuId.RegexIsMatchStr:
			case FuId.RegexIsMatchRegex:
			case FuId.MatchFindStr:
			case FuId.MatchFindRegex:
				Write("std::regex_search(");
				if (args[0].Type!.Id == FuId.StringStorageType)
					WritePostfix(args[0], ".c_str()");
				else if (IsStringPtrNotLiteral(args[0]))
					WriteBeginEnd(args[0]);
				else
					args[0].Accept(this, FuPriority.Argument);
				if (method.Id == FuId.MatchFindStr || method.Id == FuId.MatchFindRegex) {
					Write(", ");
					obj!.Accept(this, FuPriority.Argument);
				}
				Write(", ");
				if (method.Id == FuId.RegexIsMatchRegex)
					WriteRegexArgument(obj!);
				else if (method.Id == FuId.MatchFindRegex)
					WriteRegexArgument(args[1]);
				else
					WriteRegex(args, 1);
				WriteChar(')');
				break;
			case FuId.MatchGetCapture:
				StartMethodCall(obj!);
				WriteCall("str", args[0]);
				break;
			case FuId.JsonElementParse:
			case FuId.JsonElementIsObject:
			case FuId.JsonElementIsArray:
			case FuId.JsonElementIsString:
			case FuId.JsonElementIsNumber:
			case FuId.JsonElementIsBoolean:
			case FuId.JsonElementIsNull:
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				Include("charconv");
				Include("sstream");
				Include("string_view");
				this.NumberTryParse = true;
				obj!.Accept(this, FuPriority.Primary);
				if (method.CallType == FuCallType.Static)
					Write("::");
				else
					WriteMemberOp(obj!, null);
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.MathMethod:
			case FuId.MathAbs:
			case FuId.MathIsFinite:
			case FuId.MathIsNaN:
			case FuId.MathLog2:
			case FuId.MathRound:
			case FuId.MathSqrt:
				IncludeMath();
				Write("std::");
				WriteLowercase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathCeiling:
				IncludeMath();
				WriteCall("std::ceil", args[0]);
				break;
			case FuId.MathClamp:
				WriteMathClampMaxMin(type, "std::clamp", args);
				break;
			case FuId.MathFusedMultiplyAdd:
				IncludeMath();
				WriteCall("std::fma", args[0], args[1], args[2]);
				break;
			case FuId.MathIsInfinity:
				IncludeMath();
				WriteCall("std::isinf", args[0]);
				break;
			case FuId.MathMax:
				WriteMathClampMaxMin(type, "(std::max)", args);
				break;
			case FuId.MathMin:
				WriteMathClampMaxMin(type, "(std::min)", args);
				break;
			case FuId.MathTruncate:
				IncludeMath();
				WriteCall("std::trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource::");
			WriteResourceName(name);
		}

		protected override void WriteArrayPtr(FuExpr expr, FuPriority parent)
		{
			switch (expr.Type) {
			case FuArrayStorageType:
			case FuStringType when !(expr is FuLiteralString):
				WritePostfix(expr, ".data()");
				break;
			case FuDynamicPtrType:
				WritePostfix(expr, ".get()");
				break;
			case FuClassType klass when klass.Class.Id == FuId.ListClass:
				StartMethodCall(expr);
				Write("begin()");
				break;
			default:
				expr.Accept(this, parent);
				break;
			}
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			switch (type) {
			case FuStorageType:
				break;
			case FuDynamicPtrType dynamic:
				if (dynamic.Unique && expr is FuPrefixExpr prefix) {
					Debug.Assert(prefix.Op == FuToken.New);
					FuDynamicPtrType newClass = (FuDynamicPtrType) prefix.Type!;
					if (newClass.Class.Id == FuId.ArrayPtrClass)
						WriteNewUniqueArray(true, newClass.GetElementType(), prefix.Inner!);
					else
						WriteNewUnique(true, newClass);
					return;
				}
				break;
			case FuClassType klass:
				if (klass.Class.Id == FuId.StringClass) {
					if (expr.Type!.Id == FuId.NullType) {
						Include("string_view");
						Write("std::string_view()");
					}
					else
						expr.Accept(this, parent);
					return;
				}
				if (klass.Class.Id == FuId.ArrayPtrClass) {
					WriteArrayPtr(expr, parent);
					return;
				}
				if (IsSharedPtr(expr)) {
					if (klass.Class.Id == FuId.RegexClass) {
						WriteChar('&');
						expr.Accept(this, FuPriority.Primary);
					}
					else
						WritePostfix(expr, ".get()");
					return;
				}
				if (expr.Type is FuClassType && !IsCppPtr(expr)) {
					WriteChar('&');
					if (expr is FuCallExpr) {
						Write("static_cast<");
						WriteClassType(klass);
						WriteCall(" &>", expr);
					}
					else
						expr.Accept(this, FuPriority.Primary);
					return;
				}
				break;
			default:
				break;
			}
			base.WriteCoercedInternal(type, expr, parent);
		}

		protected override void WriteSelectValues(FuType type, FuSelectExpr expr)
		{
			if (expr.OnTrue.Type is FuClassType trueClass && expr.OnFalse.Type is FuClassType falseClass && !trueClass.Class.IsSameOrBaseOf(falseClass.Class) && !falseClass.Class.IsSameOrBaseOf(trueClass.Class)) {
				WriteStaticCast(type, expr.OnTrue);
				Write(" : ");
				WriteStaticCast(type, expr.OnFalse);
			}
			else
				base.WriteSelectValues(type, expr);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			Write("std::ssize(");
			WriteNotRawStringLiteral(expr, FuPriority.Argument);
			WriteChar(')');
		}

		void WriteMatchProperty(FuSymbolReference expr, string name)
		{
			StartMethodCall(expr.Left!);
			Write(name);
			Write("()");
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Include("iostream");
				Write("std::cerr");
				break;
			case FuId.ConsoleOut:
				Include("iostream");
				Write("std::cout");
				break;
			case FuId.ListCount:
			case FuId.QueueCount:
			case FuId.StackCount:
			case FuId.PriorityQueueCount:
			case FuId.HashSetCount:
			case FuId.SortedSetCount:
			case FuId.DictionaryCount:
			case FuId.SortedDictionaryCount:
			case FuId.OrderedDictionaryCount:
				Write("std::ssize(");
				WriteCollectionObject(expr.Left!, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.MatchStart:
				WriteMatchProperty(expr, "position");
				break;
			case FuId.MatchEnd:
				if (parent > FuPriority.Add)
					WriteChar('(');
				WriteMatchProperty(expr, "position");
				Write(" + ");
				WriteMatchProperty(expr, "length");
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.MatchLength:
				WriteMatchProperty(expr, "length");
				break;
			case FuId.MatchValue:
				WriteMatchProperty(expr, "str");
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		void WriteGtPtr(bool switchVar, FuExpr expr, bool get)
		{
			Write(">(");
			if (get) {
				WriteExprOrSwitchValue(switchVar, expr, FuPriority.Primary);
				Write(".get()");
			}
			else
				WriteExprOrSwitchValue(switchVar, expr, FuPriority.Argument);
			WriteChar(')');
		}

		void WriteDynamicCastConstPtr(FuSymbolReference klass, bool switchVar, FuExpr expr)
		{
			Write("dynamic_cast<const ");
			Write(klass.Symbol!.Name);
			Write(" *");
			WriteGtPtr(switchVar, expr, IsSharedPtr(expr));
		}

		void WriteIsVar(bool switchVar, FuExpr expr, FuVar def, FuPriority parent)
		{
			if (parent > FuPriority.Assign)
				WriteChar('(');
			WriteName(def);
			Write(" = ");
			if (def.Type is FuDynamicPtrType dynamic) {
				Write("std::dynamic_pointer_cast<");
				Write(dynamic.Class.Name);
				WriteGtPtr(switchVar, expr, false);
			}
			else {
				Write("dynamic_cast<");
				WriteType(def.Type!, true);
				WriteGtPtr(switchVar, expr, IsSharedPtr(expr));
			}
			if (parent > FuPriority.Assign)
				WriteChar(')');
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Plus:
				if (expr.Type!.Id == FuId.StringStorageType) {
					if (parent > FuPriority.Add)
						WriteChar('(');
					WriteStronglyCoerced(expr.Type!, expr.Left);
					Write(" + ");
					WriteStronglyCoerced(expr.Type!, expr.Right!);
					if (parent > FuPriority.Add)
						WriteChar(')');
					return;
				}
				break;
			case FuToken.Equal:
			case FuToken.NotEqual:
			case FuToken.Greater:
				FuExpr? str = IsStringEmpty(expr);
				if (str != null) {
					if (expr.Op != FuToken.Equal)
						WriteChar('!');
					WritePostfix(str!, ".empty()");
					return;
				}
				break;
			case FuToken.Assign:
				FuExpr? length = IsTrimSubstring(expr);
				if (length != null && expr.Left.Type!.Id == FuId.StringStorageType && parent == FuPriority.Statement) {
					WriteMethodCall(expr.Left, "resize", length!);
					return;
				}
				break;
			case FuToken.Is:
				switch (expr.Right) {
				case FuSymbolReference symbol:
					if (parent == FuPriority.Select || (parent >= FuPriority.Or && parent <= FuPriority.Mul))
						Write("!!");
					WriteDynamicCastConstPtr(symbol, false, expr.Left);
					return;
				case FuVar def:
					WriteIsVar(false, expr.Left, def, parent);
					return;
				default:
					throw new NotImplementedException();
				}
			default:
				break;
			}
			base.VisitBinaryExpr(expr, parent);
		}

		static bool HasLambdaCapture(FuExpr expr, FuLambdaExpr lambda)
		{
			switch (expr) {
			case FuAggregateInitializer init:
				return init.Items.Exists(item => HasLambdaCapture(item, lambda));
			case FuLiteral:
				return false;
			case FuInterpolatedString interp:
				return interp.Parts.Exists(part => HasLambdaCapture(part.Argument, lambda));
			case FuSymbolReference symbol:
				if (symbol.Left != null)
					return HasLambdaCapture(symbol.Left!, lambda);
				if (symbol.Symbol is FuMember member)
					return !member.IsStatic();
				return symbol.Symbol is FuVar && !lambda.Encloses(symbol.Symbol!);
			case FuUnaryExpr unary:
				return unary.Inner != null && HasLambdaCapture(unary.Inner!, lambda);
			case FuBinaryExpr binary:
				if (HasLambdaCapture(binary.Left, lambda))
					return true;
				return binary.Op != FuToken.Is && HasLambdaCapture(binary.Right!, lambda);
			case FuSelectExpr select:
				return HasLambdaCapture(select.Cond, lambda) || HasLambdaCapture(select.OnTrue, lambda) || HasLambdaCapture(select.OnFalse, lambda);
			case FuCallExpr call:
				return HasLambdaCapture(call.Method, lambda) || call.Arguments.Exists(arg => HasLambdaCapture(arg, lambda));
			case FuLambdaExpr inner:
				return HasLambdaCapture(inner.Body, lambda);
			default:
				throw new NotImplementedException();
			}
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			WriteChar('[');
			if (HasLambdaCapture(expr.Body, expr))
				WriteChar('&');
			Write("](");
			if (expr.First!.Type is FuOwningType || expr.First!.Type!.Id == FuId.StringStorageType) {
				Write("const ");
				WriteType(expr.First!.Type!, false);
				Write(" &");
			}
			else {
				WriteType(expr.First!.Type!, false);
				WriteChar(' ');
			}
			WriteName(expr.First!);
			Write(") { ");
			WriteTemporaries(expr.Body);
			Write("return ");
			expr.Body.Accept(this, FuPriority.Argument);
			Write("; }");
		}

		protected override void WriteUnreachable(FuAssert statement)
		{
			Include("cstdlib");
			Write("std::");
			base.WriteUnreachable(statement);
		}

		protected override void WriteConst(FuConst konst)
		{
			Write("static constexpr ");
			WriteTypeAndName(konst);
			Write(" = ");
			konst.Value!.Accept(this, FuPriority.Argument);
			WriteCharLine(';');
		}

		internal override void VisitForeach(FuForeach statement)
		{
			FuVar element = statement.GetVar();
			Write("for (");
			FuClassType collectionType = (FuClassType) statement.Collection.Type!;
			if (collectionType.Class.Id == FuId.StringClass) {
				WriteTypeAndName(element);
				Write(" : ");
				WriteNotRawStringLiteral(statement.Collection, FuPriority.Argument);
			}
			else {
				if (statement.Count() == 2) {
					Write("const auto &[");
					WriteCamelCaseNotKeyword(element.Name);
					Write(", ");
					WriteCamelCaseNotKeyword(statement.GetValueVar().Name);
					WriteChar(']');
				}
				else if (collectionType.GetElementType() is FuOwningType owning) {
					if (collectionType.GetElementType() is FuDynamicPtrType || !(element.Type is FuReadWriteClassType))
						Write("const ");
					WriteType(owning, true);
					Write(" &");
					WriteCamelCaseNotKeyword(element.Name);
				}
				else
					WriteTypeAndName(element);
				Write(" : ");
				if (collectionType.Id == FuId.MainArgsType) {
					Include("span");
					Write("std::span(argv + 1, argc - 1)");
				}
				else
					WriteCollectionObject(statement.Collection, FuPriority.Argument);
			}
			WriteChar(')');
			WriteChild(statement.Body);
		}

		protected override bool EmbedIfWhileIsVar(FuExpr expr, bool write)
		{
			if (expr is FuBinaryExpr binary && binary.Op == FuToken.Is && binary.Right is FuVar def) {
				if (write)
					WriteType(def.Type!, true);
				return true;
			}
			return false;
		}

		internal override void VisitLock(FuLock statement)
		{
			OpenBlock();
			Write("const std::lock_guard<std::recursive_mutex> lock(");
			statement.Lock.Accept(this, FuPriority.Argument);
			WriteLine(");");
			FlattenBlock(statement.Body);
			CloseBlock();
		}

		protected override void WriteStronglyCoerced(FuType type, FuExpr expr)
		{
			if (type.Id == FuId.StringStorageType && IsStringPtrNotLiteral(expr))
				WriteCall("std::string", expr);
			else {
				FuCallExpr? call = IsStringSubstring(expr);
				if (call != null && type.Id == FuId.StringStorageType && (IsUTF8GetString(call!) ? call!.Arguments[0] : call!.Method.Left)!.Type!.Id != FuId.StringStorageType) {
					Write("std::string(");
					if (IsUTF8GetString(call!)) {
						Write("reinterpret_cast<const char *>(");
						WriteArrayPtrAdd(call!.Arguments[0], call!.Arguments[1]);
						Write("), ");
						call!.Arguments[2].Accept(this, FuPriority.Argument);
					}
					else {
						WriteArrayPtrAdd(call!.Method.Left!, call!.Arguments[0]);
						Write(", ");
						call!.Arguments[1].Accept(this, FuPriority.Argument);
					}
					WriteChar(')');
				}
				else
					base.WriteStronglyCoerced(type, expr);
			}
		}

		protected override void WriteSwitchVar(FuExpr expr)
		{
			if (expr.Type!.Id == FuId.StringStorageType) {
				Write("std::string fuSwitchValue{");
				expr.Accept(this, FuPriority.Argument);
				WriteChar('}');
			}
			else
				base.WriteSwitchVar(expr);
		}

		protected override void WriteSwitchCaseCond(bool switchVar, FuExpr switchValue, FuExpr value, FuPriority parent)
		{
			switch (value) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass:
				WriteDynamicCastConstPtr(symbol, switchVar, switchValue);
				break;
			case FuVar def:
				if (parent == FuPriority.Argument)
					WriteType(def.Type!, true);
				WriteIsVar(switchVar, switchValue, def, parent);
				break;
			default:
				base.WriteSwitchCaseCond(switchVar, switchValue, value, parent);
				break;
			}
		}

		static bool IsIsVar(FuExpr expr) => expr is FuBinaryExpr binary && binary.Op == FuToken.Is && binary.Right is FuVar;

		bool HasVariables(FuStatement statement)
		{
			switch (statement) {
			case FuVar:
				return true;
			case FuAssert asrt:
				return IsIsVar(asrt.Cond);
			case FuBlock:
			case FuBreak:
			case FuConst:
			case FuContinue:
			case FuLock:
			case FuNative:
			case FuThrow:
				return false;
			case FuIf ifStatement:
				return HasTemporaries(ifStatement.Cond) && !IsIsVar(ifStatement.Cond);
			case FuLoop loop:
				return loop.Cond != null && HasTemporaries(loop.Cond!);
			case FuReturn ret:
				return ret.Value != null && HasTemporaries(ret.Value!);
			case FuSwitch switch_:
				return HasTemporaries(switch_.Value);
			case FuExpr expr:
				return HasTemporaries(expr);
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteSwitchCaseBody(List<FuStatement> statements)
		{
			bool block = false;
			int temporariesCount = this.CurrentTemporaries.Count;
			foreach (FuStatement statement in statements) {
				if (!block && HasVariables(statement)) {
					OpenBlock();
					block = true;
				}
				statement.AcceptStatement(this);
			}
			if (block)
				TrimTemporariesAndCloseBlock(temporariesCount);
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			if (statement.IsTypeMatching())
				WriteSwitchAsIfsWithGoto(statement);
			else
				base.VisitSwitch(statement);
		}

		protected override void WriteException()
		{
			Include("stdexcept");
			Write("std::runtime_error");
		}

		protected override void WriteThrowMessage(FuExpr? expr)
		{
			if (expr == null)
				Write("\"\"");
			else if (IsStringPtrNotLiteral(expr!))
				WriteCall("std::string", expr!);
			else
				expr!.Accept(this, FuPriority.Argument);
		}

		internal override void VisitThrow(FuThrow statement)
		{
			Write("throw ");
			WriteThrowArgument(statement);
			WriteCharLine(';');
		}

		void OpenNamespace(string namespace_)
		{
			if (namespace_.Length == 0)
				return;
			WriteNewLine();
			Write("namespace ");
			WriteLine(namespace_);
			WriteCharLine('{');
		}

		void CloseNamespace(string namespace_)
		{
			if (namespace_.Length != 0)
				WriteCharLine('}');
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WriteNewLine();
			WriteDoc(enu.Documentation);
			Write("enum class ");
			WriteLine(enu.Name);
			OpenBlock();
			enu.AcceptValues(this);
			WriteNewLine();
			this.Indent--;
			WriteLine("};");
			if (enu is FuEnumFlags) {
				Include("type_traits");
				this.HasEnumFlags = true;
				Write("FU_ENUM_FLAG_OPERATORS(");
				Write(enu.Name);
				WriteCharLine(')');
			}
		}

		static FuVisibility GetConstructorVisibility(FuClass klass)
		{
			switch (klass.CallType) {
			case FuCallType.Static:
				return FuVisibility.Private;
			case FuCallType.Abstract:
				return FuVisibility.Protected;
			default:
				return FuVisibility.Public;
			}
		}

		static bool HasMembersOfVisibility(FuClass klass, FuVisibility visibility)
		{
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuMember member && member.Visibility == visibility)
					return true;
			}
			return false;
		}

		protected override void WriteField(FuField field)
		{
			WriteDoc(field.Documentation);
			WriteVar(field);
			WriteCharLine(';');
		}

		void WriteParametersAndConst(FuMethod method, bool defaultArguments)
		{
			WriteParameters(method, defaultArguments);
			if (method.CallType != FuCallType.Static && !method.IsMutator())
				Write(" const");
		}

		void WriteDeclarations(FuClass klass, FuVisibility visibility, string visibilityKeyword)
		{
			bool constructor = GetConstructorVisibility(klass) == visibility;
			bool destructor = visibility == FuVisibility.Public && (klass.HasSubclasses || klass.AddsVirtualMethods());
			bool trailingNative = visibility == FuVisibility.Private && klass.Last is FuNative;
			if (!constructor && !destructor && !trailingNative && !HasMembersOfVisibility(klass, visibility))
				return;
			this.Indent--;
			WriteLine(visibilityKeyword);
			this.Indent++;
			if (constructor) {
				if (klass.Id == FuId.ExceptionClass) {
					Write("using ");
					if (klass.BaseClass.Name == "Exception")
						Write("std::runtime_error::runtime_error");
					else {
						Write(klass.BaseClass.Name);
						Write("::");
						Write(klass.BaseClass.Name);
					}
				}
				else {
					if (klass.Constructor != null)
						WriteDoc(klass.Constructor!.Documentation);
					Write(klass.Name);
					Write("()");
					if (klass.CallType == FuCallType.Static)
						Write(" = delete");
					else if (!NeedsConstructor(klass))
						Write(" = default");
				}
				WriteCharLine(';');
			}
			if (destructor) {
				Write("virtual ~");
				Write(klass.Name);
				WriteLine("() = default;");
			}
			for (FuSymbol? symbol = klass.First; symbol != null; symbol = symbol!.Next) {
				switch (symbol) {
				case FuConst konst:
					if (konst.Visibility != visibility)
						continue;
					WriteDoc(konst.Documentation);
					WriteConst(konst);
					break;
				case FuField field:
					if (field.Visibility == visibility)
						WriteField(field);
					break;
				case FuMethod method:
					if (method.Visibility != visibility || method.Id == FuId.Main)
						continue;
					WriteMethodDoc(method);
					bool pure = method.IsPure();
					switch (method.CallType) {
					case FuCallType.Static:
						Write("static ");
						if (pure)
							Write("constexpr ");
						break;
					case FuCallType.Abstract:
					case FuCallType.Virtual:
						Write("virtual ");
						break;
					default:
						break;
					}
					WriteTypeAndName(method);
					WriteParametersAndConst(method, true);
					switch (method.CallType) {
					case FuCallType.Abstract:
						Write(" = 0");
						break;
					case FuCallType.Override:
						Write(" override");
						break;
					case FuCallType.Sealed:
						Write(" final");
						break;
					default:
						break;
					}
					if (pure)
						WriteBody(method);
					else
						WriteCharLine(';');
					break;
				case FuNative nat:
					FuMember? followingMember = nat.GetFollowingMember();
					if (visibility == (followingMember != null ? followingMember!.Visibility : FuVisibility.Private))
						VisitNative(nat);
					break;
				default:
					throw new NotImplementedException();
				}
			}
		}

		protected override void WriteClassInternal(FuClass klass)
		{
			WriteNewLine();
			WriteDoc(klass.Documentation);
			OpenClass(klass, klass.CallType == FuCallType.Sealed ? " final" : "", " : public ");
			WriteDeclarations(klass, FuVisibility.Public, "public:");
			WriteDeclarations(klass, FuVisibility.Protected, "protected:");
			WriteDeclarations(klass, FuVisibility.Internal, "private: // internal");
			foreach (string name in klass.CppFriends) {
				Write("friend ");
				Write(name);
				WriteCharLine(';');
			}
			WriteDeclarations(klass, FuVisibility.Private, "private:");
			this.Indent--;
			WriteLine("};");
		}

		void WriteConstructor(FuClass klass)
		{
			if (!NeedsConstructor(klass))
				return;
			Write(klass.Name);
			Write("::");
			Write(klass.Name);
			WriteLine("()");
			OpenBlock();
			WriteConstructorBody(klass);
			CloseBlock();
		}

		protected override void WriteMethod(FuMethod method)
		{
			if (method.CallType == FuCallType.Abstract || method.IsPure())
				return;
			WriteNewLine();
			if (method.Id == FuId.Main) {
				if (method.Parameters.Count() == 1) {
					Write("int main(int argc, char **argv)");
					FuArrayStorageType argsType = (FuArrayStorageType) method.FirstParameter()!.Type!;
					if (argsType.PtrTaken) {
						this.CurrentMethod = method;
						WriteNewLine();
						OpenBlock();
						Include("string_view");
						Include("vector");
						Write("std::vector<std::string_view> ");
						WriteName(method.FirstParameter()!);
						WriteLine(" { argv + 1, argv + argc };");
						FlattenBlock(method.Body!);
						CloseBlock();
						this.CurrentMethod = null;
						return;
					}
				}
				else
					Write("int main()");
			}
			else {
				WriteType(method.Type!, true);
				WriteChar(' ');
				Write(method.Parent!.Name);
				Write("::");
				WriteCamelCaseNotKeyword(method.Name);
				WriteParametersAndConst(method, false);
			}
			WriteBody(method);
		}

		void WriteForwardClass(FuClass klass)
		{
			Write("class ");
			Write(klass.Name);
			WriteCharLine(';');
		}

		void WriteResources(SortedDictionary<string, List<byte>> resources, bool define)
		{
			if (resources.Count == 0)
				return;
			WriteNewLine();
			WriteLine("namespace");
			OpenBlock();
			WriteLine("namespace FuResource");
			OpenBlock();
			foreach ((string name, List<byte> content) in resources) {
				if (!define)
					Write("extern ");
				Include("array");
				Include("cstdint");
				Write("const std::array<uint8_t, ");
				VisitLiteralLong(content.Count, FuPriority.Argument);
				Write("> ");
				WriteResourceName(name);
				if (define) {
					WriteLine(" = {");
					WriteChar('\t');
					WriteBytes(content);
					Write(" }");
				}
				WriteCharLine(';');
			}
			CloseBlock();
			CloseBlock();
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.WrittenTypes.Clear();
			this.InHeaderFile = true;
			this.HasJsonElement = false;
			this.HasPriorityQueue = false;
			this.UsingStringViewLiterals = false;
			this.HasEnumFlags = false;
			this.NumberTryParse = false;
			this.StringReplace = false;
			this.StringToLower = false;
			this.StringToUpper = false;
			OpenStringWriter();
			OpenNamespace(namespace_);
			WriteRegexOptionsEnum(program);
			for (FuSymbol? type = program.First; type != null; type = type!.Next) {
				switch (type) {
				case FuClass klass:
					WriteForwardClass(klass);
					break;
				case FuEnum enu:
					WriteEnum(enu);
					break;
				default:
					throw new NotImplementedException();
				}
			}
			foreach (FuClass klass in program.Classes)
				WriteClass(klass, program);
			CloseNamespace(namespace_);
			CreateHeaderFile(outputFile, ".hpp");
			if (this.HasEnumFlags) {
				WriteLine("#define FU_ENUM_FLAG_OPERATORS(T) \\");
				WriteLine("\tinline constexpr T operator~(T a) { return static_cast<T>(~static_cast<std::underlying_type_t<T>>(a)); } \\");
				WriteLine("\tinline constexpr T operator&(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) & static_cast<std::underlying_type_t<T>>(b)); } \\");
				WriteLine("\tinline constexpr T operator|(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) | static_cast<std::underlying_type_t<T>>(b)); } \\");
				WriteLine("\tinline constexpr T operator^(T a, T b) { return static_cast<T>(static_cast<std::underlying_type_t<T>>(a) ^ static_cast<std::underlying_type_t<T>>(b)); } \\");
				WriteLine("\tinline constexpr T &operator&=(T &a, T b) { return (a = a & b); } \\");
				WriteLine("\tinline constexpr T &operator|=(T &a, T b) { return (a = a | b); } \\");
				WriteLine("\tinline constexpr T &operator^=(T &a, T b) { return (a = a ^ b); }");
			}
			if (this.HasJsonElement)
				WriteLine("class JsonElement;");
			CloseStringWriter();
			CloseFile();
			this.InHeaderFile = false;
			OpenStringWriter();
			WriteResources(program.Resources, false);
			OpenNamespace(namespace_);
			foreach (FuClass klass in program.Classes) {
				WriteConstructor(klass);
				WriteMethods(klass);
			}
			WriteResources(program.Resources, true);
			CloseNamespace(namespace_);
			if (this.StringReplace) {
				Include("string");
				Include("string_view");
			}
			CreateImplementationFile(program, outputFile, ".hpp");
			if (this.UsingStringViewLiterals)
				WriteLine("using namespace std::string_view_literals;");
			if (this.NumberTryParse) {
				WriteNewLine();
				WriteLine("template <class T, class... Args>");
				WriteLine("bool FuNumber_TryParse(T &number, std::string_view s, Args... args)");
				OpenBlock();
				WriteLine("const char *end = s.data() + s.size();");
				WriteLine("auto result = std::from_chars(s.data(), end, number, args...);");
				WriteLine("if (result.ec == std::errc{} && result.ptr == end)");
				WriteLine("\treturn true;");
				WriteLine("number = 0;");
				WriteLine("return false;");
				CloseBlock();
			}
			if (this.StringReplace) {
				WriteNewLine();
				WriteLine("static std::string FuString_Replace(std::string_view s, std::string_view oldValue, std::string_view newValue)");
				OpenBlock();
				WriteLine("std::string result;");
				WriteLine("result.reserve(s.size());");
				WriteLine("for (std::string_view::size_type i = 0;;) {");
				WriteLine("\tauto j = s.find(oldValue, i);");
				WriteLine("\tif (j == std::string::npos) {");
				WriteLine("\t\tresult.append(s, i);");
				WriteLine("\t\treturn result;");
				WriteLine("\t}");
				WriteLine("\tresult.append(s, i, j - i);");
				WriteLine("\tresult.append(newValue);");
				WriteLine("\ti = j + oldValue.size();");
				WriteCharLine('}');
				CloseBlock();
			}
			if (this.StringToLower || this.StringToUpper) {
				WriteNewLine();
				WriteLine("#ifdef _WIN32");
				WriteNewLine();
				WriteLine("#include <Windows.h>");
				WriteNewLine();
				WriteLine("static std::string FuString_Win32LCMap(std::string_view s, DWORD flags)");
				OpenBlock();
				WriteLine("int size = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int) s.size(), nullptr, 0);");
				WriteLine("std::wstring wide(size, 0);");
				WriteLine("MultiByteToWideChar(CP_UTF8, 0, s.data(), (int) s.size(), wide.data(), size);");
				WriteLine("size = LCMapStringEx(LOCALE_NAME_SYSTEM_DEFAULT, LCMAP_LINGUISTIC_CASING | flags, wide.data(), size, nullptr, 0, nullptr, nullptr, 0);");
				WriteLine("std::wstring wideResult(size, 0);");
				WriteLine("LCMapStringEx(LOCALE_NAME_SYSTEM_DEFAULT, LCMAP_LINGUISTIC_CASING | flags, wide.data(), wide.size(), wideResult.data(), size, nullptr, nullptr, 0);");
				WriteLine("int resultSize = WideCharToMultiByte(CP_UTF8, 0, wideResult.data(), size, nullptr, 0, nullptr, nullptr);");
				WriteLine("std::string result(resultSize, 0);");
				WriteLine("WideCharToMultiByte(CP_UTF8, 0, wideResult.data(), size, result.data(), resultSize, nullptr, nullptr);");
				WriteLine("return result;");
				CloseBlock();
				if (this.StringToLower) {
					WriteNewLine();
					WriteLine("static std::string FuString_ToLower(std::string_view s)");
					OpenBlock();
					WriteLine("return FuString_Win32LCMap(s, LCMAP_LOWERCASE);");
					CloseBlock();
				}
				if (this.StringToUpper) {
					WriteNewLine();
					WriteLine("static std::string FuString_ToUpper(std::string_view s)");
					OpenBlock();
					WriteLine("return FuString_Win32LCMap(s, LCMAP_UPPERCASE);");
					CloseBlock();
				}
				WriteNewLine();
				WriteLine("#else");
				WriteNewLine();
				WriteLine("#include <unicode/unistr.h>");
				if (this.StringToLower) {
					WriteNewLine();
					WriteLine("static std::string FuString_ToLower(std::string_view s)");
					OpenBlock();
					WriteLine("std::string result;");
					WriteLine("return icu::UnicodeString::fromUTF8(s).toLower().toUTF8String(result);");
					CloseBlock();
				}
				if (this.StringToUpper) {
					WriteNewLine();
					WriteLine("static std::string FuString_ToUpper(std::string_view s)");
					OpenBlock();
					WriteLine("std::string result;");
					WriteLine("return icu::UnicodeString::fromUTF8(s).toUpper().toUTF8String(result);");
					CloseBlock();
				}
				WriteNewLine();
				WriteLine("#endif");
			}
			if (this.HasPriorityQueue) {
				WriteLine("template <class TElement, class TPriority>");
				WriteLine("class FuPriorityQueueEntry");
				OpenBlock();
				WriteLine("TPriority priority;");
				WriteLine("TElement element;");
				this.Indent--;
				WriteLine("public:");
				this.Indent++;
				WriteLine("FuPriorityQueueEntry(const TElement &element, const TPriority &priority) : priority(priority), element(element) {}");
				WriteLine("const TElement &get() const { return element; }");
				WriteLine("bool operator<(const FuPriorityQueueEntry &that) const { return that.priority < priority; }");
				this.Indent--;
				WriteLine("};");
			}
			if (this.HasJsonElement) {
				foreach (FuClass klass in program.System.JsonClasses)
					WriteForwardClass(klass);
				foreach (FuClass klass in program.System.JsonClasses)
					WriteClassInternal(klass);
				foreach (FuClass klass in program.System.JsonClasses)
					WriteMethods(klass);
			}
			CloseStringWriter();
			CloseFile();
		}
	}

	public class GenCs : GenTyped
	{

		bool NewArray;

		protected override string GetTargetName() => "C#";

		protected override void StartDocLine()
		{
			Write("/// ");
		}

		protected override void WriteDocPara(FuDocPara para, bool many)
		{
			if (many) {
				WriteNewLine();
				Write("/// <para>");
			}
			foreach (FuDocInline inline in para.Children) {
				switch (inline) {
				case FuDocText text:
					WriteXmlDoc(text.Text, false);
					break;
				case FuDocCode code:
					switch (code.Text) {
					case "true":
					case "false":
					case "null":
						Write("<see langword=\"");
						Write(code.Text);
						Write("\" />");
						break;
					default:
						Write("<c>");
						WriteXmlDoc(code.Text, false);
						Write("</c>");
						break;
					}
					break;
				case FuDocLine:
					WriteNewLine();
					StartDocLine();
					break;
				default:
					throw new NotImplementedException();
				}
			}
			if (many)
				Write("</para>");
		}

		protected override void WriteDocList(FuDocList list)
		{
			WriteNewLine();
			WriteLine("/// <list type=\"bullet\">");
			foreach (FuDocPara item in list.Items) {
				Write("/// <item>");
				WriteDocPara(item, false);
				WriteLine("</item>");
			}
			Write("/// </list>");
		}

		protected override void WriteDoc(FuCodeDoc? doc)
		{
			if (doc == null)
				return;
			Write("/// <summary>");
			WriteDocPara(doc!.Summary, false);
			WriteLine("</summary>");
			if (doc!.Details.Count > 0) {
				Write("/// <remarks>");
				if (doc!.Details.Count == 1)
					WriteDocBlock(doc!.Details[0], false);
				else {
					foreach (FuDocBlock block in doc!.Details)
						WriteDocBlock(block, true);
				}
				WriteLine("</remarks>");
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			if (symbol is FuConst konst && konst.InMethod != null) {
				Write(konst.InMethod!.Name);
				WriteChar('_');
				Write(symbol.Name);
				if (konst.InMethodIndex > 0)
					VisitLiteralLong(konst.InMethodIndex, FuPriority.Primary);
				return;
			}
			Write(symbol.Name);
			switch (symbol.Name) {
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
				WriteChar('_');
				break;
			default:
				break;
			}
		}

		protected override int GetLiteralChars() => 0x10000;

		void WriteVisibility(FuVisibility visibility)
		{
			switch (visibility) {
			case FuVisibility.Private:
				break;
			case FuVisibility.Internal:
				Write("internal ");
				break;
			case FuVisibility.Protected:
				Write("protected ");
				break;
			case FuVisibility.Public:
				Write("public ");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void WriteCallType(FuCallType callType, string sealedString)
		{
			switch (callType) {
			case FuCallType.Static:
				Write("static ");
				break;
			case FuCallType.Normal:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Virtual:
				Write("virtual ");
				break;
			case FuCallType.Override:
				Write("override ");
				break;
			case FuCallType.Sealed:
				Write(sealedString);
				break;
			}
		}

		void WriteElementType(FuType elementType)
		{
			Include("System.Collections.Generic");
			WriteChar('<');
			WriteType(elementType, false);
			WriteChar('>');
		}

		protected override void WriteType(FuType type, bool promote)
		{
			switch (type) {
			case FuIntegerType:
				switch (GetTypeId(type, promote)) {
				case FuId.SByteRange:
					Write("sbyte");
					break;
				case FuId.ByteRange:
					Write("byte");
					break;
				case FuId.ShortRange:
					Write("short");
					break;
				case FuId.UShortRange:
					Write("ushort");
					break;
				case FuId.IntType:
				case FuId.NIntType:
					Write("int");
					break;
				case FuId.LongType:
					Write("long");
					break;
				default:
					throw new NotImplementedException();
				}
				break;
			case FuClassType klass:
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Write("string");
					break;
				case FuId.ArrayPtrClass:
				case FuId.ArrayStorageClass:
					WriteType(klass.GetElementType(), false);
					Write("[]");
					break;
				case FuId.ListClass:
				case FuId.QueueClass:
				case FuId.StackClass:
				case FuId.HashSetClass:
				case FuId.SortedSetClass:
					Write(klass.Class.Name);
					WriteElementType(klass.GetElementType());
					break;
				case FuId.PriorityQueueClass:
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.OrderedDictionaryClass:
					Include("System.Collections.Generic");
					Write(klass.Class.Name);
					WriteChar('<');
					WriteType(klass.GetKeyType(), false);
					Write(", ");
					WriteType(klass.GetValueType(), false);
					WriteChar('>');
					break;
				case FuId.TextWriterClass:
				case FuId.StringWriterClass:
					Include("System.IO");
					Write(klass.Class.Name);
					break;
				case FuId.RegexClass:
				case FuId.MatchClass:
					Include("System.Text.RegularExpressions");
					Write(klass.Class.Name);
					break;
				case FuId.JsonElementClass:
					Include("System.Text.Json");
					Write("JsonElement");
					break;
				case FuId.LockClass:
					Write("object");
					break;
				default:
					Write(klass.Class.Name);
					break;
				}
				if (type.Nullable)
					WriteChar('?');
				break;
			default:
				Write(type.Name);
				break;
			}
		}

		protected override void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			if (left.Type != null && left.Type!.Nullable)
				WriteChar('!');
			WriteChar('.');
		}

		protected override void WriteIndexingInfix(FuExpr collection)
		{
			if (collection.Type!.Nullable)
				WriteChar('!');
		}

		protected override void WriteNewWithFields(FuReadWriteClassType type, FuAggregateInitializer init)
		{
			Write("new ");
			WriteType(type, false);
			WriteObjectLiteral(init, " = ");
		}

		protected override void WriteCoercedLiteral(FuType? type, FuExpr expr)
		{
			if (expr is FuLiteralChar && type is FuRangeType range && range.Max <= 0xff)
				WriteStaticCast(type!, expr);
			else {
				base.WriteCoercedLiteral(type, expr);
				if (expr.Type != null && expr.Type!.Nullable && type != null && !type!.Nullable)
					WriteChar('!');
			}
		}

		protected override void WriteStaticCast(FuType type, FuExpr expr)
		{
			if (expr is FuPrefixExpr unary && unary.Op == FuToken.Tilde && unary.Inner is FuLiteralLong literal && (type.Id == FuId.ByteRange || type.Id == FuId.UShortRange))
				VisitLiteralLong(literal.Value ^ (type.Id == FuId.ByteRange ? 0xff : 0xffff), FuPriority.Primary);
			else {
				base.WriteStaticCast(type, expr);
				if (expr.Type!.Nullable && !type.Nullable)
					WriteChar('!');
			}
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			base.WriteCoercedInternal(type, expr, parent);
			if (expr.Type!.Nullable && !type.Nullable)
				WriteChar('!');
		}

		protected override bool IsPromoted(FuExpr expr) => base.IsPromoted(expr) || expr is FuLiteralChar;

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			if (expr.IsToString('u')) {
				WriteCall("char.ConvertFromUtf32", expr.Parts[0].Argument);
				return;
			}
			Write("$\"");
			foreach (FuInterpolatedPart part in expr.Parts) {
				WriteDoublingBraces(part.Prefix);
				WriteChar('{');
				if (part.Format == 'U' || part.Format == 'u')
					WriteCall("char.ConvertFromUtf32", part.Argument);
				else
					part.Argument.Accept(this, FuPriority.SelectCond);
				if (part.WidthExpr != null) {
					WriteChar(',');
					VisitLiteralLong(part.Width, FuPriority.Argument);
				}
				if (part.Format != ' ' && part.Format != 'U' && part.Format != 'u') {
					WriteChar(':');
					WriteChar(part.Format);
					if (part.Precision >= 0)
						VisitLiteralLong(part.Precision, FuPriority.Argument);
				}
				WriteChar('}');
			}
			WriteDoublingBraces(expr.Suffix);
			WriteChar('"');
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			if (elementType is FuStorageType) {
				this.NewArray = true;
				Write("Fu.NewArray(");
				lengthExpr.Accept(this, FuPriority.Argument);
				Write(", () => ");
				WriteNewStorage(elementType);
				WriteChar(')');
			}
			else {
				Write("new ");
				WriteType(elementType.GetBaseType(), false);
				WriteChar('[');
				lengthExpr.Accept(this, FuPriority.Argument);
				WriteChar(']');
				while (elementType is FuClassType array && array.IsArray()) {
					Write("[]");
					elementType = array.GetElementType();
				}
			}
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			Write("new ");
			WriteType(klass, false);
			Write("()");
		}

		protected override bool HasInitCode(FuNamedValue def) => false;

		protected override void WriteInitCode(FuNamedValue def)
		{
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource.");
			WriteResourceName(name);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WritePostfix(expr, ".Length");
		}

		protected override void WriteArrayLength(FuExpr expr, FuPriority parent)
		{
			WritePostfix(expr, ".Length");
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Include("System");
				Write("Console.Error");
				break;
			case FuId.ConsoleOut:
				Include("System");
				Write("Console.Out");
				break;
			case FuId.MatchStart:
				WritePostfix(expr.Left!, ".Index");
				break;
			case FuId.MatchEnd:
				if (parent > FuPriority.Add)
					WriteChar('(');
				WritePostfix(expr.Left!, ".Index + ");
				WriteStringLength(expr.Left!);
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.MathNaN:
			case FuId.MathNegativeInfinity:
			case FuId.MathPositiveInfinity:
				Write("float.");
				Write(expr.Symbol!.Name);
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		void WriteNotNullArgument(FuExpr expr)
		{
			if (expr.Type!.Nullable) {
				expr.Accept(this, FuPriority.Primary);
				WriteChar('!');
			}
			else
				expr.Accept(this, FuPriority.Argument);
		}

		void WriteJsonElementIs(FuExpr obj, string name, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			WritePostfix(obj, ".ValueKind == JsonValueKind.");
			Write(name);
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.EnumHasFlag:
			case FuId.StringContains:
			case FuId.StringEndsWith:
			case FuId.StringReplace:
			case FuId.StringStartsWith:
			case FuId.StringSubstring:
			case FuId.StringToLower:
			case FuId.StringToUpper:
			case FuId.ListAddRange:
			case FuId.ListClear:
			case FuId.ListContains:
			case FuId.ListCopyTo:
			case FuId.ListIndexOf:
			case FuId.ListRemoveAt:
			case FuId.ListRemoveRange:
			case FuId.ListSortAll:
			case FuId.QueueClear:
			case FuId.QueueDequeue:
			case FuId.QueuePeek:
			case FuId.StackClear:
			case FuId.StackPeek:
			case FuId.StackPop:
			case FuId.PriorityQueueClear:
			case FuId.PriorityQueueDequeue:
			case FuId.PriorityQueuePeek:
			case FuId.HashSetClear:
			case FuId.HashSetContains:
			case FuId.HashSetRemove:
			case FuId.SortedSetClear:
			case FuId.SortedSetContains:
			case FuId.SortedSetRemove:
			case FuId.DictionaryClear:
			case FuId.DictionaryContainsKey:
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryClear:
			case FuId.SortedDictionaryContainsKey:
			case FuId.SortedDictionaryRemove:
			case FuId.OrderedDictionaryClear:
			case FuId.OrderedDictionaryContainsKey:
			case FuId.OrderedDictionaryRemove:
			case FuId.TextWriterFlush:
			case FuId.ConsoleReadLine:
			case FuId.StringWriterToString:
			case FuId.BitConverterInt32BitsToSingle:
			case FuId.BitConverterInt64BitsToDouble:
			case FuId.BitConverterSingleToInt32Bits:
			case FuId.BitConverterDoubleToInt64Bits:
			case FuId.ConvertToBase64String:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				if (obj != null) {
					obj!.Accept(this, FuPriority.Primary);
					WriteMemberOp(obj!, null);
				}
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				WriteStaticCast(type, args[0]);
				break;
			case FuId.EnumToInt:
				Write("(int) ");
				obj!.Accept(this, FuPriority.Primary);
				break;
			case FuId.IntTryParse:
			case FuId.NIntTryParse:
			case FuId.LongTryParse:
			case FuId.FloatTryParse:
			case FuId.DoubleTryParse:
				WriteType(obj!.Type!, false);
				Write(".TryParse(");
				WriteNotNullArgument(args[0]);
				if (args.Count == 2) {
					if (!(args[1] is FuLiteralLong radix) || radix.Value != 16)
						NotSupported(args[1], "Radix");
					Include("System.Globalization");
					Write(", NumberStyles.HexNumber, null");
				}
				Write(", out ");
				obj!.Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.StringIndexOf:
			case FuId.StringLastIndexOf:
				obj!.Accept(this, FuPriority.Primary);
				WriteMemberOp(obj!, null);
				Write(method.Name);
				WriteStringMethodArgs(method, args);
				break;
			case FuId.ArrayBinarySearchAll:
			case FuId.ArrayBinarySearchPart:
				Include("System");
				Write("Array.BinarySearch(");
				WriteNotNullArgument(obj!);
				Write(", ");
				if (args.Count == 3) {
					args[1].Accept(this, FuPriority.Argument);
					Write(", ");
					args[2].Accept(this, FuPriority.Argument);
					Write(", ");
				}
				WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.ArrayContains:
				Include("System.Linq");
				WriteMethodCall(obj!, "Contains", args[0]);
				break;
			case FuId.ArrayCopyTo:
				Include("System");
				Write("Array.Copy(");
				WriteNotNullArgument(obj!);
				Write(", ");
				WriteCoercedArgs(method, args);
				WriteChar(')');
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				Include("System");
				if (args[0] is FuLiteral literal && literal.IsDefaultValue()) {
					Write("Array.Clear(");
					WriteNotNullArgument(obj!);
					if (args.Count == 1) {
						Write(", 0, ");
						WriteArrayStorageLength(obj!, FuPriority.Argument);
					}
				}
				else {
					Write("Array.Fill(");
					WriteNotNullArgument(obj!);
					Write(", ");
					WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				}
				if (args.Count == 3) {
					Write(", ");
					args[1].Accept(this, FuPriority.Argument);
					Write(", ");
					args[2].Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
				break;
			case FuId.ArraySortAll:
				Include("System");
				WriteCall("Array.Sort", obj!);
				break;
			case FuId.ArraySortPart:
				Include("System");
				WriteCall("Array.Sort", obj!, args[0], args[1]);
				break;
			case FuId.ListAdd:
			case FuId.HashSetAdd:
			case FuId.SortedSetAdd:
				WriteListAdd(obj!, "Add", args);
				break;
			case FuId.ListAll:
				WriteMethodCall(obj!, "TrueForAll", args[0]);
				break;
			case FuId.ListAny:
				WriteMethodCall(obj!, "Exists", args[0]);
				break;
			case FuId.ListInsert:
				WriteListInsert(obj!, "Insert", args);
				break;
			case FuId.ListLast:
				WritePostfix(obj!, "[^1]");
				break;
			case FuId.QueueEnqueue:
				WriteListAdd(obj!, "Enqueue", args);
				break;
			case FuId.StackPush:
				WriteListAdd(obj!, "Push", args);
				break;
			case FuId.ListSortPart:
				WritePostfix(obj!, ".Sort(");
				WriteCoercedArgs(method, args);
				Write(", null)");
				break;
			case FuId.PriorityQueueEnqueue:
				WritePostfix(obj!, ".Enqueue(");
				WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				Write(", ");
				WriteNotPromoted(obj!.Type!.AsClassType().GetValueType(), args[1]);
				WriteChar(')');
				break;
			case FuId.DictionaryAdd:
				WritePostfix(obj!, ".Add(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteNewStorage(obj!.Type!.AsClassType().GetValueType());
				WriteChar(')');
				break;
			case FuId.TextWriterWrite:
			case FuId.TextWriterWriteLine:
			case FuId.ConsoleWrite:
			case FuId.ConsoleWriteLine:
				if (method.Id == FuId.ConsoleWrite || method.Id == FuId.ConsoleWriteLine)
					Include("System");
				obj!.Accept(this, FuPriority.Primary);
				WriteMemberOp(obj!, null);
				Write(method.Name);
				WriteChar('(');
				if (args.Count != 0) {
					if (args[0] is FuLiteralChar) {
						Write("(int) ");
						args[0].Accept(this, FuPriority.Primary);
					}
					else
						args[0].Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
				break;
			case FuId.TextWriterWriteChar:
				WriteCharMethodCall(obj!, "Write", args[0]);
				break;
			case FuId.TextWriterWriteCodePoint:
				WritePostfix(obj!, ".Write(");
				if (args[0] is FuLiteralChar literalChar && literalChar.Value < 0x10000)
					args[0].Accept(this, FuPriority.Argument);
				else {
					Include("System.Text");
					WriteCall("new Rune", args[0]);
				}
				WriteChar(')');
				break;
			case FuId.StringWriterClear:
				WritePostfix(obj!, ".GetStringBuilder().Clear()");
				break;
			case FuId.UTF8GetByteCount:
				Include("System.Text");
				WriteCall("Encoding.UTF8.GetByteCount", args[0]);
				break;
			case FuId.UTF8GetBytesAlloc:
				Include("System.Text");
				WriteCall("Encoding.UTF8.GetBytes", args[0]);
				break;
			case FuId.UTF8GetBytesCopy:
				Include("System.Text");
				Write("Encoding.UTF8.GetBytes(");
				WriteNotNullArgument(args[0]);
				Write(", 0, ");
				WritePostfix(args[0], ".Length, ");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.UTF8GetString:
				Include("System.Text");
				Write("Encoding.UTF8.GetString");
				WriteInParentheses(args);
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				Include("System");
				Write("Environment.GetEnvironmentVariable");
				WriteInParentheses(args);
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Include("System");
				Write("DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()");
				break;
			case FuId.RegexCompile:
				Include("System.Text.RegularExpressions");
				Write("new Regex");
				WriteInParentheses(args);
				break;
			case FuId.RegexEscape:
			case FuId.RegexIsMatchStr:
			case FuId.RegexIsMatchRegex:
				Include("System.Text.RegularExpressions");
				obj!.Accept(this, FuPriority.Primary);
				WriteChar('.');
				Write(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MatchFindStr:
				Include("System.Text.RegularExpressions");
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = Regex.Match");
				WriteInParentheses(args);
				Write(").Success");
				break;
			case FuId.MatchFindRegex:
				Include("System.Text.RegularExpressions");
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ");
				WriteMethodCall(args[1], "Match", args[0]);
				Write(").Success");
				break;
			case FuId.MatchGetCapture:
				WritePostfix(obj!, ".Groups[");
				args[0].Accept(this, FuPriority.Argument);
				Write("].Value");
				break;
			case FuId.JsonElementParse:
				Write("JsonDocument.Parse(");
				WriteNotNullArgument(args[0]);
				Write(").RootElement");
				break;
			case FuId.JsonElementIsObject:
				WriteJsonElementIs(obj!, "Object", parent);
				break;
			case FuId.JsonElementIsArray:
				WriteJsonElementIs(obj!, "Array", parent);
				break;
			case FuId.JsonElementIsString:
				WriteJsonElementIs(obj!, "String", parent);
				break;
			case FuId.JsonElementIsNumber:
				WriteJsonElementIs(obj!, "Number", parent);
				break;
			case FuId.JsonElementIsBoolean:
				if (parent > FuPriority.CondOr)
					WriteChar('(');
				WritePostfix(obj!, ".ValueKind == JsonValueKind.True || ");
				WritePostfix(obj!, ".ValueKind == JsonValueKind.False");
				if (parent > FuPriority.CondOr)
					WriteChar(')');
				break;
			case FuId.JsonElementIsNull:
				WriteJsonElementIs(obj!, "Null", parent);
				break;
			case FuId.JsonElementGetObject:
				Include("System.Linq");
				WritePostfix(obj!, ".EnumerateObject().ToDictionary(p => p.Name, p => p.Value)");
				break;
			case FuId.JsonElementGetArray:
				Include("System.Linq");
				WritePostfix(obj!, ".EnumerateArray().ToList()");
				break;
			case FuId.JsonElementGetString:
				WritePostfix(obj!, ".GetString()!");
				break;
			case FuId.MathMethod:
			case FuId.MathCeiling:
			case FuId.MathFusedMultiplyAdd:
			case FuId.MathLog2:
			case FuId.MathRound:
			case FuId.MathSqrt:
			case FuId.MathTruncate:
				Include("System");
				Write("Math");
				if (!args.Exists(arg => arg.Type!.Id == FuId.DoubleType))
					WriteChar('F');
				WriteChar('.');
				Write(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathAbs:
			case FuId.MathClamp:
			case FuId.MathMax:
			case FuId.MathMin:
				Include("System");
				Write("Math.");
				Write(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathIsFinite:
			case FuId.MathIsInfinity:
			case FuId.MathIsNaN:
				Write("double.");
				WriteCall(method.Name, args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteOpAssignRight(FuBinaryExpr expr)
		{
			WriteAssignRight(expr);
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
				if (parent > FuPriority.Assign)
					WriteChar('(');
				expr.Left.Accept(this, FuPriority.Assign);
				WriteChar(' ');
				Write(expr.GetOpString());
				WriteChar(' ');
				WriteAssignRight(expr);
				if (parent > FuPriority.Assign)
					WriteChar(')');
				break;
			default:
				base.VisitBinaryExpr(expr, parent);
				break;
			}
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			WriteName(expr.First!);
			Write(" => ");
			expr.Body.Accept(this, FuPriority.Statement);
		}

		protected override void DefineObjectLiteralTemporary(FuUnaryExpr expr)
		{
		}

		protected override void DefineIsVar(FuBinaryExpr binary)
		{
		}

		protected override void WriteAssert(FuAssert statement)
		{
			if (statement.CompletesNormally()) {
				Include("System.Diagnostics");
				Write("Debug.Assert(");
				statement.Cond.Accept(this, FuPriority.Argument);
				if (statement.Message != null) {
					Write(", ");
					statement.Message!.Accept(this, FuPriority.Argument);
				}
			}
			else {
				Include("System");
				Write("throw new NotImplementedException(");
				if (statement.Message != null)
					statement.Message!.Accept(this, FuPriority.Argument);
			}
			WriteLine(");");
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("foreach (");
			if (statement.Collection.Type is FuClassType dict && dict.Class.TypeParameterCount == 2) {
				WriteChar('(');
				WriteTypeAndName(statement.GetVar());
				Write(", ");
				WriteTypeAndName(statement.GetValueVar());
				WriteChar(')');
			}
			else
				WriteTypeAndName(statement.GetVar());
			Write(" in ");
			statement.Collection.Accept(this, FuPriority.Argument);
			WriteChar(')');
			WriteChild(statement.Body);
		}

		internal override void VisitLock(FuLock statement)
		{
			WriteCall("lock ", statement.Lock);
			WriteChild(statement.Body);
		}

		protected override void WriteException()
		{
			Include("System");
			Write("Exception");
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WriteNewLine();
			WriteDoc(enu.Documentation);
			if (enu is FuEnumFlags) {
				Include("System");
				WriteLine("[Flags]");
			}
			WritePublic(enu);
			Write("enum ");
			WriteLine(enu.Name);
			OpenBlock();
			enu.AcceptValues(this);
			WriteNewLine();
			CloseBlock();
		}

		protected override void WriteRegexOptionsEnum(FuProgram program)
		{
			if (program.RegexOptionsEnum)
				Include("System.Text.RegularExpressions");
		}

		protected override void WriteConst(FuConst konst)
		{
			WriteNewLine();
			WriteDoc(konst.Documentation);
			WriteVisibility(konst.Visibility);
			Write(konst.Type is FuArrayStorageType ? "static readonly " : "const ");
			WriteTypeAndName(konst);
			Write(" = ");
			WriteCoercedExpr(konst.Type!, konst.Value!);
			WriteCharLine(';');
		}

		protected override void WriteField(FuField field)
		{
			WriteNewLine();
			WriteDoc(field.Documentation);
			WriteVisibility(field.Visibility);
			if (field.Type!.IsFinal() && !field.IsAssignableStorage())
				Write("readonly ");
			WriteVar(field);
			if (!field.Type!.Nullable && field.Type is FuClassType && (field.Type!.IsFinal() ? field.Value is FuLiteralNull && !(field.Type is FuArrayStorageType) : field.Value == null))
				Write(" = null!");
			WriteCharLine(';');
		}

		protected override void WriteParameterDoc(FuVar param, bool first)
		{
			Write("/// <param name=\"");
			WriteName(param);
			Write("\">");
			WriteDocPara(param.Documentation!.Summary, false);
			WriteLine("</param>");
		}

		protected override void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
			Write("/// <exception cref=\"");
			WriteExceptionClass(decl.Symbol!);
			Write("\">");
			WriteDocPara(decl.Documentation!.Summary, false);
			WriteLine("</exception>");
		}

		protected override bool IsShortMethod(FuMethod method) => method.Body is FuReturn;

		protected override void WriteMethod(FuMethod method)
		{
			if (method.Id == FuId.ClassToString && method.CallType == FuCallType.Abstract)
				return;
			WriteNewLine();
			WriteDoc(method.Documentation);
			WriteParametersAndThrowsDoc(method);
			WriteVisibility(method.Visibility);
			if (method.Id == FuId.ClassToString)
				Write("override ");
			else
				WriteCallType(method.CallType, "sealed override ");
			WriteTypeAndName(method);
			WriteParameters(method, method.Id != FuId.Main);
			WriteBody(method);
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			WriteNewLine();
			WriteDoc(klass.Documentation);
			WritePublic(klass);
			WriteCallType(klass.CallType, "sealed ");
			OpenClass(klass, "", " : ");
			if (NeedsConstructor(klass)) {
				if (klass.Constructor != null) {
					WriteDoc(klass.Constructor!.Documentation);
					WriteVisibility(klass.Constructor!.Visibility);
				}
				else
					Write("internal ");
				Write(klass.Name);
				WriteLine("()");
				OpenBlock();
				WriteConstructorBody(klass);
				CloseBlock();
			}
			else if (klass.Id == FuId.ExceptionClass) {
				WriteExceptionConstructor(klass, "() { }");
				WriteExceptionConstructor(klass, "(String message) : base(message) { }");
				WriteExceptionConstructor(klass, "(String message, Exception innerException) : base(message, innerException) { }");
			}
			WriteMembers(klass, true);
			CloseBlock();
		}

		void WriteLib()
		{
			if (this.NewArray) {
				Include("System");
				WriteNewLine();
				WriteLine("static class Fu");
				OpenBlock();
				WriteLine("public static T[] NewArray<T>(int size, Func<T> f)");
				OpenBlock();
				WriteLine("T[] a = new T[size];");
				WriteLine("for (int i = 0; i < size; i++)");
				WriteLine("\ta[i] = f();");
				WriteLine("return a;");
				CloseBlock();
				CloseBlock();
			}
		}

		void WriteResources(SortedDictionary<string, List<byte>> resources)
		{
			WriteNewLine();
			WriteLine("static class FuResource");
			OpenBlock();
			foreach ((string name, List<byte> content) in resources) {
				Write("internal static readonly byte[] ");
				WriteResourceName(name);
				WriteLine(" = {");
				WriteChar('\t');
				WriteBytes(content);
				WriteLine(" };");
			}
			CloseBlock();
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.NewArray = false;
			OpenStringWriter();
			if (namespace_.Length != 0) {
				Write("namespace ");
				WriteLine(namespace_);
				OpenBlock();
			}
			WriteTopLevelNatives(program);
			WriteTypes(program);
			WriteLib();
			if (program.Resources.Count > 0)
				WriteResources(program.Resources);
			if (namespace_.Length != 0)
				CloseBlock();
			CreateFile(null, outputFile);
			WriteLine("#nullable enable");
			WriteIncludes("using ", ";");
			CloseStringWriter();
			CloseFile();
		}
	}

	public class GenD : GenCCppD
	{

		bool HasListInsert;

		bool HasListRemoveAt;

		bool HasQueueDequeue;

		bool HasStackPop;

		bool HasSortedDictionaryInsert;

		bool HasSortedDictionaryFind;

		bool BitConverter;

		protected override string GetTargetName() => "D";

		protected override void StartDocLine()
		{
			Write("/// ");
		}

		protected override void WriteDocPara(FuDocPara para, bool many)
		{
			if (many) {
				WriteNewLine();
				StartDocLine();
			}
			foreach (FuDocInline inline in para.Children) {
				switch (inline) {
				case FuDocText text:
					WriteXmlDoc(text.Text, false);
					break;
				case FuDocCode code:
					WriteChar('`');
					WriteXmlDoc(code.Text, false);
					WriteChar('`');
					break;
				case FuDocLine:
					WriteNewLine();
					StartDocLine();
					break;
				default:
					throw new NotImplementedException();
				}
			}
			if (many)
				WriteNewLine();
		}

		protected override void WriteParameterDoc(FuVar param, bool first)
		{
			if (first) {
				StartDocLine();
				WriteLine("Params:");
			}
			StartDocLine();
			WriteName(param);
			Write(" = ");
			WriteDocPara(param.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected override void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
			Write("/// Throws: ");
			WriteExceptionClass(decl.Symbol!);
			WriteChar(' ');
			WriteDocPara(decl.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected override void WriteDocList(FuDocList list)
		{
			WriteLine("///");
			WriteLine("/// <ul>");
			foreach (FuDocPara item in list.Items) {
				Write("/// <li>");
				WriteDocPara(item, false);
				WriteLine("</li>");
			}
			WriteLine("/// </ul>");
			Write("///");
		}

		protected override void WriteDoc(FuCodeDoc? doc)
		{
			if (doc == null)
				return;
			StartDocLine();
			WriteDocPara(doc!.Summary, false);
			WriteNewLine();
			if (doc!.Details.Count > 0) {
				StartDocLine();
				if (doc!.Details.Count == 1)
					WriteDocBlock(doc!.Details[0], false);
				else {
					foreach (FuDocBlock block in doc!.Details)
						WriteDocBlock(block, true);
				}
				WriteNewLine();
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			if (symbol is FuContainerType) {
				Write(symbol.Name);
				return;
			}
			WriteCamelCase(symbol.Name);
			switch (symbol.Name) {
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
				WriteChar('_');
				break;
			default:
				break;
			}
		}

		protected override int GetLiteralChars() => 0x10000;

		void WriteVisibility(FuVisibility visibility)
		{
			switch (visibility) {
			case FuVisibility.Private:
				Write("private ");
				break;
			case FuVisibility.Internal:
			case FuVisibility.Public:
				break;
			case FuVisibility.Protected:
				Write("protected ");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void WriteCallType(FuCallType callType, string sealedString)
		{
			switch (callType) {
			case FuCallType.Static:
				Write("static ");
				break;
			case FuCallType.Normal:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Virtual:
				break;
			case FuCallType.Override:
				Write("override ");
				break;
			case FuCallType.Sealed:
				Write(sealedString);
				break;
			}
		}

		static bool IsCreateWithNew(FuType type)
		{
			if (type is FuClassType klass) {
				if (klass is FuStorageType stg)
					return stg.Class.Id != FuId.ArrayStorageClass;
				return true;
			}
			return false;
		}

		static bool IsTransitiveConst(FuClassType array)
		{
			while (!(array is FuReadWriteClassType)) {
				if (!(array.GetElementType() is FuClassType element))
					return true;
				if (element.Class.Id != FuId.ArrayPtrClass)
					return false;
				array = element;
			}
			return false;
		}

		static bool IsJsonElementList(FuClassType list) => list.GetElementType() is FuClassType json && json.Class.Id == FuId.JsonElementClass;

		static bool IsStructPtr(FuType type) => type is FuClassType ptr && (ptr.Class.Id == FuId.ListClass || ptr.Class.Id == FuId.StackClass || ptr.Class.Id == FuId.QueueClass) && !IsJsonElementList(ptr);

		void WriteElementType(FuType type)
		{
			WriteType(type, false);
			if (IsStructPtr(type))
				WriteChar('*');
		}

		protected override void WriteType(FuType type, bool promote)
		{
			switch (type) {
			case FuIntegerType:
				switch (GetTypeId(type, promote)) {
				case FuId.SByteRange:
					Write("byte");
					break;
				case FuId.ByteRange:
					Write("ubyte");
					break;
				case FuId.ShortRange:
					Write("short");
					break;
				case FuId.UShortRange:
					Write("ushort");
					break;
				case FuId.IntType:
					Write("int");
					break;
				case FuId.NIntType:
					Write("ptrdiff_t");
					break;
				case FuId.LongType:
					Write("long");
					break;
				default:
					throw new NotImplementedException();
				}
				break;
			case FuClassType klass:
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Write("string");
					break;
				case FuId.ArrayPtrClass:
				case FuId.ArrayStorageClass:
					if (promote && IsTransitiveConst(klass)) {
						Write("const(");
						WriteElementType(klass.GetElementType());
						WriteChar(')');
					}
					else
						WriteElementType(klass.GetElementType());
					WriteChar('[');
					if (klass.Id != FuId.MainArgsType && klass is FuArrayStorageType arrayStorage)
						VisitLiteralLong(arrayStorage.Length, FuPriority.Argument);
					WriteChar(']');
					break;
				case FuId.ListClass:
				case FuId.StackClass:
					if (IsJsonElementList(klass)) {
						Include("std.json");
						Write("JSONValue[]");
					}
					else {
						Include("std.container.array");
						Write("Array!(");
						WriteElementType(klass.GetElementType());
						WriteChar(')');
					}
					break;
				case FuId.QueueClass:
					Include("std.container.dlist");
					Write("DList!(");
					WriteElementType(klass.GetElementType());
					WriteChar(')');
					break;
				case FuId.HashSetClass:
					Write("bool[");
					WriteElementType(klass.GetElementType());
					WriteChar(']');
					break;
				case FuId.DictionaryClass:
					WriteElementType(klass.GetValueType());
					WriteChar('[');
					WriteType(klass.GetKeyType(), false);
					WriteChar(']');
					break;
				case FuId.SortedSetClass:
					Include("std.container.rbtree");
					Write("RedBlackTree!(");
					WriteElementType(klass.GetElementType());
					WriteChar(')');
					break;
				case FuId.SortedDictionaryClass:
					Include("std.container.rbtree");
					Include("std.typecons");
					Write("RedBlackTree!(Tuple!(");
					WriteElementType(klass.GetKeyType());
					Write(", ");
					WriteElementType(klass.GetValueType());
					Write("), \"a[0] < b[0]\")");
					break;
				case FuId.OrderedDictionaryClass:
					Include("std.typecons");
					Write("Tuple!(Array!(");
					WriteElementType(klass.GetValueType());
					Write("), \"data\", size_t[");
					WriteType(klass.GetKeyType(), false);
					Write("], \"dict\")");
					break;
				case FuId.TextWriterClass:
					Include("std.stdio");
					Write("File");
					break;
				case FuId.RegexClass:
					Include("std.regex");
					Write("Regex!char");
					break;
				case FuId.MatchClass:
					Include("std.regex");
					Write("Captures!string");
					break;
				case FuId.JsonElementClass:
					Include("std.json");
					Write("JSONValue");
					break;
				case FuId.LockClass:
					Write("Object");
					break;
				default:
					Write(klass.Class.Name);
					break;
				}
				break;
			default:
				Write(type.Name);
				break;
			}
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteType(value.Type!, true);
			if (IsStructPtr(value.Type!))
				WriteChar('*');
			WriteChar(' ');
			WriteName(value);
		}

		internal override void VisitAggregateInitializer(FuAggregateInitializer expr)
		{
			Write("[ ");
			WriteCoercedLiterals(expr.Type!.AsClassType().GetElementType(), expr.Items);
			Write(" ]");
		}

		protected override void WriteStaticCast(FuType type, FuExpr expr)
		{
			Write("cast(");
			WriteType(type, false);
			Write(") ");
			GetStaticCastInner(type, expr).Accept(this, FuPriority.Primary);
		}

		protected override void WriteInterpolatedStringArg(FuInterpolatedPart part)
		{
			if (part.Format == 'U' || part.Format == 'u') {
				Write("cast(dchar) ");
				part.Argument.Accept(this, FuPriority.Primary);
			}
			else
				base.WriteInterpolatedStringArg(part);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			Include("std.format");
			Write("format(");
			WritePrintf(expr, false);
		}

		protected override void WriteStorageInit(FuNamedValue def)
		{
			Write(" = ");
			WriteNewStorage(def.Type!);
		}

		protected override void WriteVarInit(FuNamedValue def)
		{
			if (def.Type is FuArrayStorageType)
				return;
			base.WriteVarInit(def);
		}

		protected override bool HasInitCode(FuNamedValue def)
		{
			if (def.Value != null && !(def.Value is FuLiteral))
				return true;
			FuType type = def.Type!;
			if (type is FuArrayStorageType array) {
				while (array.GetElementType() is FuArrayStorageType innerArray)
					array = innerArray;
				type = array.GetElementType();
			}
			return type is FuStorageType;
		}

		protected override void WriteInitField(FuField field)
		{
			WriteInitCode(field);
		}

		protected override void WriteInitCode(FuNamedValue def)
		{
			if (!HasInitCode(def))
				return;
			if (def.Type is FuArrayStorageType array) {
				int nesting = 0;
				while (array.GetElementType() is FuArrayStorageType innerArray) {
					OpenLoop("size_t", nesting++, array.Length);
					array = innerArray;
				}
				if (array.GetElementType() is FuStorageType klass) {
					OpenLoop("size_t", nesting++, array.Length);
					WriteArrayElement(def, nesting);
					Write(" = ");
					WriteNew(klass, FuPriority.Argument);
					WriteCharLine(';');
				}
				while (--nesting >= 0)
					CloseBlock();
			}
			else {
				if (def.Type is FuReadWriteClassType klass) {
					switch (klass.Class.Id) {
					case FuId.StringClass:
					case FuId.ArrayPtrClass:
					case FuId.ArrayStorageClass:
					case FuId.HashSetClass:
					case FuId.DictionaryClass:
					case FuId.SortedDictionaryClass:
					case FuId.OrderedDictionaryClass:
					case FuId.RegexClass:
					case FuId.MatchClass:
					case FuId.LockClass:
						break;
					default:
						if (def.Parent is FuClass) {
							WriteName(def);
							Write(" = ");
							if (def.Value == null)
								WriteNew(klass, FuPriority.Argument);
							else
								WriteCoercedExpr(def.Type!, def.Value!);
							WriteCharLine(';');
						}
						base.WriteInitCode(def);
						break;
					}
				}
			}
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			Write("new ");
			WriteType(elementType, false);
			WriteChar('[');
			lengthExpr.Accept(this, FuPriority.Argument);
			WriteChar(']');
		}

		void WriteStaticInitializer(FuType type)
		{
			WriteChar('(');
			WriteType(type, false);
			Write(").init");
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			if (IsCreateWithNew(klass)) {
				Write("new ");
				WriteType(klass, false);
				if (parent == FuPriority.Primary)
					Write("()");
			}
			else
				WriteStaticInitializer(klass);
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource.");
			WriteResourceName(name);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WritePostfix(expr, ".length");
		}

		void WriteClassReference(FuExpr expr, FuPriority priority = FuPriority.Primary)
		{
			if (IsStructPtr(expr.Type!)) {
				Write("(*");
				expr.Accept(this, priority);
				WriteChar(')');
			}
			else
				expr.Accept(this, priority);
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Write("stderr");
				break;
			case FuId.ConsoleOut:
				Write("stdout");
				break;
			case FuId.ListCount:
			case FuId.StackCount:
			case FuId.HashSetCount:
			case FuId.SortedSetCount:
			case FuId.DictionaryCount:
			case FuId.SortedDictionaryCount:
				WriteStringLength(expr.Left!);
				break;
			case FuId.QueueCount:
				Include("std.range");
				WriteClassReference(expr.Left!);
				Write("[].walkLength");
				break;
			case FuId.MatchStart:
				WritePostfix(expr.Left!, ".pre.length");
				break;
			case FuId.MatchEnd:
				if (parent > FuPriority.Add)
					WriteChar('(');
				WritePostfix(expr.Left!, ".pre.length + ");
				WritePostfix(expr.Left!, ".hit.length");
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.MatchLength:
				WritePostfix(expr.Left!, ".hit.length");
				break;
			case FuId.MatchValue:
				WritePostfix(expr.Left!, ".hit");
				break;
			case FuId.MathNaN:
				Write("double.nan");
				break;
			case FuId.MathNegativeInfinity:
				Write("-double.infinity");
				break;
			case FuId.MathPositiveInfinity:
				Write("double.infinity");
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		void WriteTryParseAssign(FuExpr obj, List<FuExpr> args)
		{
			obj.Accept(this, FuPriority.Assign);
			Write(" = ");
			Include("std.conv");
			WritePostfix(args[0], ".to!");
			WriteType(obj.Type!, false);
			if (args.Count == 2) {
				WriteChar('(');
				args[1].Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
		}

		protected override void WriteTryParseStatement(FuCallExpr call, FuStatement? onParsed, FuStatement? onFailure)
		{
			Write("try ");
			OpenBlock();
			WriteTryParseAssign(call.Method.Left!, call.Arguments);
			EndStatement();
			EndTryParse(call, onParsed, "catch (ConvException e_) ", onFailure);
		}

		void WriteWrite(List<FuExpr> args, bool newLine)
		{
			Include("std.stdio");
			if (args.Count == 0)
				Write("writeln()");
			else if (args[0] is FuInterpolatedString interpolated) {
				Write(newLine ? "writefln(" : "writef(");
				WritePrintf(interpolated, false);
			}
			else
				WriteCall(newLine ? "writeln" : "write", args[0]);
		}

		void WriteSlice(FuExpr obj, FuExpr offset, FuExpr? length)
		{
			WriteClassReference(obj, FuPriority.Primary);
			WriteChar('[');
			if (!offset.IsLiteralZero() || length != null) {
				offset.Accept(this, FuPriority.Argument);
				Write(" .. ");
				if (length == null)
					WriteChar('$');
				else if (offset is FuLiteralLong)
					WriteAdd(offset, length!);
				else {
					Write("$][0 .. ");
					length!.Accept(this, FuPriority.Argument);
				}
			}
			WriteChar(']');
		}

		void WriteInsertedArg(FuType type, List<FuExpr> args, int index = 0)
		{
			if (args.Count <= index) {
				FuReadWriteClassType klass = (FuReadWriteClassType) type;
				WriteNew(klass, FuPriority.Argument);
			}
			else
				WriteCoercedExpr(type, args[index]);
			WriteChar(')');
		}

		void WriteJsonElementIs(FuExpr obj, string name, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			WritePostfix(obj, ".type == JSONType.");
			Write(name);
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.ListClear:
			case FuId.QueueClear:
			case FuId.StackClear:
			case FuId.HashSetRemove:
			case FuId.DictionaryRemove:
			case FuId.TextWriterFlush:
				if (obj != null) {
					if (IsReferenceTo(obj!, FuId.BasePtr))
						Write("super.");
					else {
						WriteClassReference(obj!);
						WriteChar('.');
					}
				}
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				WriteStaticCast(type, args[0]);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				obj!.Accept(this, parent);
				break;
			case FuId.IntTryParse:
			case FuId.NIntTryParse:
			case FuId.LongTryParse:
			case FuId.FloatTryParse:
			case FuId.DoubleTryParse:
				Include("std.conv");
				Write("() { try { ");
				WriteTryParseAssign(obj!, args);
				Write("; return true; } catch (ConvException e_) { ");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = 0; return false; } }()");
				break;
			case FuId.StringContains:
				Include("std.algorithm");
				WriteMethodCall(obj!, "canFind", args[0]);
				break;
			case FuId.StringEndsWith:
				Include("std.string");
				WriteMethodCall(obj!, "endsWith", args[0]);
				break;
			case FuId.StringIndexOf:
				Include("std.string");
				WriteMethodCall(obj!, "indexOf", args[0], args.Count == 2 ? args[1] : null);
				break;
			case FuId.StringLastIndexOf:
				Include("std.string");
				WriteMethodCall(obj!, "lastIndexOf", args[0]);
				break;
			case FuId.StringReplace:
				Include("std.string");
				WriteMethodCall(obj!, "replace", args[0], args[1]);
				break;
			case FuId.StringStartsWith:
				Include("std.string");
				WriteMethodCall(obj!, "startsWith", args[0]);
				break;
			case FuId.StringSubstring:
				WriteSlice(obj!, args[0], args.Count == 2 ? args[1] : null);
				break;
			case FuId.StringToLower:
				Include("std.uni");
				WritePostfix(obj!, ".toLower()");
				break;
			case FuId.StringToUpper:
				Include("std.uni");
				WritePostfix(obj!, ".toUpper()");
				break;
			case FuId.ArrayBinarySearchAll:
			case FuId.ArrayBinarySearchPart:
				Include("std.range");
				Write("() { size_t fubegin = ");
				if (args.Count == 3)
					args[1].Accept(this, FuPriority.Argument);
				else
					WriteChar('0');
				Write("; auto fusearch = ");
				WriteClassReference(obj!);
				WriteChar('[');
				if (args.Count == 3) {
					Write("fubegin .. fubegin + ");
					args[2].Accept(this, FuPriority.Add);
				}
				Write("].assumeSorted.trisect(");
				WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				Write("); return fusearch[1].length ? fubegin + fusearch[0].length : -1; }()");
				break;
			case FuId.ArrayContains:
			case FuId.ListContains:
				Include("std.algorithm");
				WriteClassReference(obj!);
				WriteCall("[].canFind", args[0]);
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				Include("std.algorithm");
				WriteSlice(obj!, args[0], args[3]);
				Write(".copy(");
				WriteSlice(args[1], args[2], null);
				WriteChar(')');
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				Include("std.algorithm");
				if (args.Count == 3)
					WriteSlice(obj!, args[1], args[2]);
				else {
					WriteClassReference(obj!);
					Write("[]");
				}
				Write(".fill(");
				WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.ArraySortAll:
			case FuId.ArraySortPart:
			case FuId.ListSortAll:
			case FuId.ListSortPart:
				Include("std.algorithm");
				if (args.Count == 2)
					WriteSlice(obj!, args[0], args[1]);
				else {
					WriteClassReference(obj!);
					Write("[]");
				}
				Write(".sort");
				break;
			case FuId.ListAdd:
			case FuId.QueueEnqueue:
				WritePostfix(obj!, ".insertBack(");
				WriteInsertedArg(obj!.Type!.AsClassType().GetElementType(), args);
				break;
			case FuId.ListAddRange:
				WriteClassReference(obj!);
				Write(" ~= ");
				WriteClassReference(args[0]);
				Write("[]");
				break;
			case FuId.ListAll:
				Include("std.algorithm");
				WriteClassReference(obj!);
				WriteCall("[].all!", args[0]);
				break;
			case FuId.ListAny:
				Include("std.algorithm");
				WriteClassReference(obj!);
				WriteCall("[].any!", args[0]);
				break;
			case FuId.ListInsert:
				if (obj!.IsSimple()) {
					WritePostfix(obj!, ".insertAfter((*");
					WritePostfix(obj!, ")[0 .. ");
					args[0].Accept(this, FuPriority.Argument);
					Write("], ");
					WriteInsertedArg(obj!.Type!.AsClassType().GetElementType(), args, 1);
				}
				else {
					this.HasListInsert = true;
					WritePostfix(obj!, ".insertInPlace(");
					args[0].Accept(this, FuPriority.Argument);
					Write(", ");
					WriteInsertedArg(obj!.Type!.AsClassType().GetElementType(), args, 1);
				}
				break;
			case FuId.ListLast:
				WritePostfix(obj!, ".back");
				break;
			case FuId.ListRemoveAt:
			case FuId.ListRemoveRange:
				if (obj!.IsSimple() && args[0].IsSimple()) {
					WritePostfix(obj!, ".linearRemove((*");
					WritePostfix(obj!, ")[");
					args[0].Accept(this, FuPriority.Argument);
					Write(" .. ");
					if (method.Id == FuId.ListRemoveAt) {
						StartAdd(args[0]);
						WriteChar('1');
					}
					else
						WriteAdd(args[0], args[1]);
					Write("])");
				}
				else {
					this.HasListRemoveAt = true;
					WritePostfix(obj!, ".removeAt");
					WriteInParentheses(args);
				}
				break;
			case FuId.ListIndexOf:
				Include("std.algorithm");
				WriteClassReference(obj!);
				WriteCall("[].countUntil", args[0]);
				break;
			case FuId.QueueDequeue:
				WriteClassReference(obj!);
				if (parent == FuPriority.Statement)
					Write(".removeFront");
				else {
					this.HasQueueDequeue = true;
					Include("std.container.dlist");
					Write(".dequeue()");
				}
				break;
			case FuId.QueuePeek:
				WritePostfix(obj!, ".front");
				break;
			case FuId.StackPeek:
				WritePostfix(obj!, ".back");
				break;
			case FuId.StackPush:
				WriteClassReference(obj!);
				Write(" ~= ");
				WriteCoercedExpr(obj!.Type!.AsClassType().GetElementType(), args[0]);
				break;
			case FuId.StackPop:
				WriteClassReference(obj!);
				if (parent == FuPriority.Statement)
					Write(".removeBack");
				else {
					this.HasStackPop = true;
					Write(".pop()");
				}
				break;
			case FuId.HashSetAdd:
				WritePostfix(obj!, ".require(");
				WriteCoercedExpr(obj!.Type!.AsClassType().GetElementType(), args[0]);
				Write(", true)");
				break;
			case FuId.HashSetClear:
			case FuId.SortedSetClear:
			case FuId.DictionaryClear:
			case FuId.SortedDictionaryClear:
				WritePostfix(obj!, ".clear()");
				break;
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
			case FuId.DictionaryContainsKey:
				WriteContains(obj!, args[0], parent);
				break;
			case FuId.SortedSetAdd:
				WritePostfix(obj!, ".insert(");
				WriteInsertedArg(obj!.Type!.AsClassType().GetElementType(), args, 0);
				break;
			case FuId.SortedSetRemove:
				WriteMethodCall(obj!, "removeKey", args[0]);
				break;
			case FuId.DictionaryAdd:
				if (obj!.Type!.AsClassType().Class.Id == FuId.SortedDictionaryClass) {
					this.HasSortedDictionaryInsert = true;
					WritePostfix(obj!, ".replace(");
				}
				else
					WritePostfix(obj!, ".require(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteInsertedArg(obj!.Type!.AsClassType().GetValueType(), args, 1);
				break;
			case FuId.SortedDictionaryContainsKey:
				if (parent > FuPriority.And)
					WriteChar('(');
				Write("tuple(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteStaticInitializer(obj!.Type!.AsClassType().GetValueType());
				Write(") in ");
				WriteClassReference(obj!);
				if (parent > FuPriority.And)
					WriteChar(')');
				break;
			case FuId.SortedDictionaryRemove:
				WriteClassReference(obj!);
				Write(".removeKey(tuple(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteStaticInitializer(obj!.Type!.AsClassType().GetValueType());
				Write("))");
				break;
			case FuId.TextWriterWrite:
			case FuId.TextWriterWriteLine:
				WritePostfix(obj!, ".");
				WriteWrite(args, method.Id == FuId.TextWriterWriteLine);
				break;
			case FuId.TextWriterWriteChar:
				WritePostfix(obj!, ".write(");
				if (!(args[0] is FuLiteralChar))
					Write("cast(char) ");
				args[0].Accept(this, FuPriority.Primary);
				WriteChar(')');
				break;
			case FuId.TextWriterWriteCodePoint:
				WritePostfix(obj!, ".write(cast(dchar) ");
				args[0].Accept(this, FuPriority.Primary);
				WriteChar(')');
				break;
			case FuId.ConsoleReadLine:
				Include("std.stdio");
				Include("std.string");
				Write("readln.chomp");
				break;
			case FuId.ConsoleWrite:
			case FuId.ConsoleWriteLine:
				Write("stdout.");
				WriteWrite(args, method.Id == FuId.ConsoleWriteLine);
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				Include("std.process");
				WriteCall("environment.get", args[0]);
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Include("std.datetime");
				Write("(Clock.currTime() - SysTime(unixTimeToStdTime(0))).total!\"msecs\"");
				break;
			case FuId.BitConverterInt32BitsToSingle:
			case FuId.BitConverterInt64BitsToDouble:
			case FuId.BitConverterSingleToInt32Bits:
			case FuId.BitConverterDoubleToInt64Bits:
				this.BitConverter = true;
				Write("fuBitCast!(");
				WriteType(type, false);
				Write(", ");
				WriteType(method.FirstParameter()!.Type!, false);
				WriteCall(")", args[0]);
				break;
			case FuId.ConvertToBase64String:
				Include("std.base64");
				Write("Base64.encode(");
				if (IsWholeArray(args[0], args[1], args[2]))
					args[0].Accept(this, FuPriority.Argument);
				else
					WriteSlice(args[0], args[1], args[2]);
				WriteChar(')');
				break;
			case FuId.UTF8GetByteCount:
				WritePostfix(args[0], ".length");
				break;
			case FuId.UTF8GetBytesAlloc:
				Include("std.string");
				WritePostfix(args[0], ".representation");
				break;
			case FuId.UTF8GetBytesCopy:
				Include("std.string");
				Include("std.algorithm");
				WritePostfix(args[0], ".representation.copy(");
				WriteSlice(args[1], args[2], null);
				WriteChar(')');
				break;
			case FuId.UTF8GetString:
				Write("cast(string) ");
				WriteSlice(args[0], args[1], args[2]);
				Write(".idup");
				break;
			case FuId.RegexCompile:
				Include("std.regex");
				Write("regex(");
				args[0].Accept(this, FuPriority.Argument);
				WriteRegexOptions(args, ", \"", "", "\"", "i", "m", "s");
				WriteChar(')');
				break;
			case FuId.RegexEscape:
				Include("std.regex");
				Include("std.conv");
				WritePostfix(args[0], ".escaper.to!string");
				break;
			case FuId.RegexIsMatchRegex:
				Include("std.regex");
				WritePostfix(args[0], ".matchFirst(");
				(args.Count > 1 ? args[1] : obj)!.Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.RegexIsMatchStr:
				Include("std.regex");
				WritePostfix(args[0], ".matchFirst(");
				if (GetRegexOptions(args) != RegexOptions.None)
					Write("regex(");
				(args.Count > 1 ? args[1] : obj)!.Accept(this, FuPriority.Argument);
				WriteRegexOptions(args, ", \"", "", "\")", "i", "m", "s");
				WriteChar(')');
				break;
			case FuId.MatchFindStr:
				Include("std.regex");
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ");
				args[0].Accept(this, FuPriority.Primary);
				Write(".matchFirst(");
				if (GetRegexOptions(args) != RegexOptions.None)
					Write("regex(");
				args[1].Accept(this, FuPriority.Argument);
				WriteRegexOptions(args, ", \"", "", "\")", "i", "m", "s");
				Write("))");
				break;
			case FuId.MatchFindRegex:
				Include("std.regex");
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ");
				WriteMethodCall(args[0], "matchFirst", args[1]);
				WriteChar(')');
				break;
			case FuId.MatchGetCapture:
				WriteIndexing(obj!, args[0]);
				break;
			case FuId.JsonElementParse:
				WriteCall("parseJSON", args[0]);
				break;
			case FuId.JsonElementIsObject:
				WriteJsonElementIs(obj!, "object", parent);
				break;
			case FuId.JsonElementIsArray:
				WriteJsonElementIs(obj!, "array", parent);
				break;
			case FuId.JsonElementIsString:
				WriteJsonElementIs(obj!, "string", parent);
				break;
			case FuId.JsonElementIsNumber:
				WriteJsonElementIs(obj!, "float_", parent);
				break;
			case FuId.JsonElementIsBoolean:
				if (parent > FuPriority.CondOr)
					WriteChar('(');
				WritePostfix(obj!, ".type == JSONType.true_ || ");
				WritePostfix(obj!, ".type == JSONType.false_");
				if (parent > FuPriority.CondOr)
					WriteChar(')');
				break;
			case FuId.JsonElementIsNull:
				WriteJsonElementIs(obj!, "null_", parent);
				break;
			case FuId.JsonElementGetObject:
				WritePostfix(obj!, ".object");
				break;
			case FuId.JsonElementGetArray:
				WritePostfix(obj!, ".array");
				break;
			case FuId.JsonElementGetString:
				WritePostfix(obj!, ".str");
				break;
			case FuId.JsonElementGetDouble:
				WritePostfix(obj!, ".get!double");
				break;
			case FuId.JsonElementGetBoolean:
				WritePostfix(obj!, ".boolean");
				break;
			case FuId.MathMethod:
			case FuId.MathLog2:
			case FuId.MathSqrt:
				Include("std.math");
				WriteMathFloating(type, method, args);
				break;
			case FuId.MathAbs:
			case FuId.MathIsFinite:
			case FuId.MathIsInfinity:
			case FuId.MathIsNaN:
			case FuId.MathRound:
				Include("std.math");
				WriteCamelCase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathCeiling:
				Include("std.math");
				WriteCall("ceil", args[0]);
				break;
			case FuId.MathClamp:
			case FuId.MathMax:
			case FuId.MathMin:
				Include("std.algorithm");
				WriteLowercase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathFusedMultiplyAdd:
				Include("std.math");
				WriteCall("fma", args[0], args[1], args[2]);
				break;
			case FuId.MathTruncate:
				Include("std.math");
				WriteCall("trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			WriteClassReference(expr.Left);
			FuClassType klass = (FuClassType) expr.Left.Type!;
			switch (klass.Class.Id) {
			case FuId.ArrayPtrClass:
			case FuId.ArrayStorageClass:
			case FuId.ListClass:
			case FuId.DictionaryClass:
				WriteChar('[');
				expr.Right!.Accept(this, FuPriority.Argument);
				WriteChar(']');
				break;
			case FuId.SortedDictionaryClass:
				Debug.Assert(parent != FuPriority.Assign);
				this.HasSortedDictionaryFind = true;
				Include("std.container.rbtree");
				Include("std.typecons");
				Write(".find(");
				WriteStronglyCoerced(klass.GetKeyType(), expr.Right!);
				WriteChar(')');
				break;
			case FuId.OrderedDictionaryClass:
				NotSupported(expr, "OrderedDictionary");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		static bool IsIsComparable(FuExpr expr) => expr is FuLiteralNull || (expr.Type is FuClassType klass && klass.Class.Id == FuId.ArrayPtrClass);

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if ((left != null && IsIsComparable(left!)) || IsIsComparable(right))
				WriteEqualExpr(left, right, parent, not ? " !is " : " is ");
			else
				base.WriteEqual(left, right, parent, not);
		}

		protected override void WriteAssign(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left is FuBinaryExpr indexing && indexing.Op == FuToken.LeftBracket && indexing.Left.Type is FuClassType dict) {
				switch (dict.Class.Id) {
				case FuId.SortedDictionaryClass:
					this.HasSortedDictionaryInsert = true;
					WritePostfix(indexing.Left, ".replace(");
					indexing.Right!.Accept(this, FuPriority.Argument);
					Write(", ");
					WriteNotPromoted(expr.Type!, expr.Right!);
					WriteChar(')');
					return;
				default:
					break;
				}
			}
			base.WriteAssign(expr, parent);
		}

		void WriteIsVar(bool switchVar, FuExpr left, FuExpr right, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			switch (right) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass klass:
				Write("cast(");
				Write(klass.Name);
				Write(") ");
				WriteExprOrSwitchValue(switchVar, left, FuPriority.Primary);
				break;
			case FuVar def:
				WriteChar('(');
				WriteName(def);
				Write(" = cast(");
				Write(def.Type!.Name);
				Write(") ");
				WriteExprOrSwitchValue(switchVar, left, FuPriority.Primary);
				WriteChar(')');
				break;
			default:
				throw new NotImplementedException();
			}
			Write(" !is null");
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Is:
				WriteIsVar(false, expr.Left, expr.Right!, parent >= FuPriority.Or && parent <= FuPriority.Mul ? FuPriority.Primary : parent);
				return;
			case FuToken.Plus:
				if (expr.Type!.Id == FuId.StringStorageType) {
					expr.Left.Accept(this, FuPriority.Assign);
					Write(" ~ ");
					expr.Right!.Accept(this, FuPriority.Assign);
					return;
				}
				break;
			case FuToken.AddAssign:
				if (expr.Left.Type!.Id == FuId.StringStorageType) {
					expr.Left.Accept(this, FuPriority.Assign);
					Write(" ~= ");
					WriteAssignRight(expr);
					return;
				}
				break;
			default:
				break;
			}
			base.VisitBinaryExpr(expr, parent);
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			WriteName(expr.First!);
			Write(" => ");
			expr.Body.Accept(this, FuPriority.Statement);
		}

		internal override void VisitExpr(FuExpr statement)
		{
			if (!TryWriteTryParse(statement, null, null))
				base.VisitExpr(statement);
		}

		protected override void WriteAssert(FuAssert statement)
		{
			Write("assert(");
			statement.Cond.Accept(this, FuPriority.Argument);
			if (statement.Message != null) {
				Write(", ");
				statement.Message!.Accept(this, FuPriority.Argument);
			}
			WriteLine(");");
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("foreach (");
			if (statement.Collection.Type is FuClassType dict && dict.Class.TypeParameterCount == 2) {
				WriteTypeAndName(statement.GetVar());
				Write(", ");
				WriteTypeAndName(statement.GetValueVar());
			}
			else
				WriteTypeAndName(statement.GetVar());
			Write("; ");
			WriteClassReference(statement.Collection);
			if (statement.Collection.Type is FuClassType set && set.Class.Id == FuId.HashSetClass)
				Write(".byKey");
			WriteChar(')');
			WriteChild(statement.Body);
		}

		internal override void VisitIf(FuIf statement)
		{
			if (!TryWriteIfTryParse(statement))
				base.VisitIf(statement);
		}

		internal override void VisitLock(FuLock statement)
		{
			WriteCall("synchronized ", statement.Lock);
			WriteChild(statement.Body);
		}

		protected override void WriteSwitchCaseTypeVar(FuExpr value)
		{
			DefineVar(value);
		}

		protected override void WriteSwitchCaseCond(bool switchVar, FuExpr switchValue, FuExpr value, FuPriority parent)
		{
			switch (value) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass:
				WriteIsVar(switchVar, switchValue, value, parent);
				break;
			case FuVar:
				WriteIsVar(switchVar, switchValue, value, parent);
				break;
			default:
				base.WriteSwitchCaseCond(switchVar, switchValue, value, parent);
				break;
			}
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			WriteTemporaries(statement.Value);
			if (statement.IsTypeMatching() || statement.HasWhen())
				WriteSwitchAsIfsWithGoto(statement);
			else {
				StartSwitch(statement);
				WriteLine("default:");
				this.Indent++;
				if (statement.DefaultBody.Count > 0)
					WriteSwitchCaseBody(statement.DefaultBody);
				else
					WriteLine("assert(false);");
				this.Indent--;
				WriteCharLine('}');
			}
		}

		protected override void WriteThrowMessage(FuExpr? expr)
		{
			if (expr == null)
				Write("\"\"");
			else
				expr!.Accept(this, FuPriority.Argument);
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WriteNewLine();
			WriteDoc(enu.Documentation);
			WritePublic(enu);
			Write("enum ");
			Write(enu.Name);
			OpenBlock();
			enu.AcceptValues(this);
			WriteNewLine();
			CloseBlock();
		}

		protected override void WriteConst(FuConst konst)
		{
			WriteDoc(konst.Documentation);
			Write("static immutable ");
			WriteTypeAndName(konst);
			Write(" = ");
			WriteCoercedExpr(konst.Type!, konst.Value!);
			WriteCharLine(';');
		}

		protected override void WriteField(FuField field)
		{
			WriteNewLine();
			WriteDoc(field.Documentation);
			WriteVisibility(field.Visibility);
			WriteTypeAndName(field);
			if (field.Value is FuLiteral) {
				Write(" = ");
				WriteCoercedExpr(field.Type!, field.Value!);
			}
			WriteCharLine(';');
		}

		protected override bool IsShortMethod(FuMethod method) => method.Body is FuReturn ret && !HasTemporaries(ret.Value!);

		protected override void WriteMethod(FuMethod method)
		{
			if (method.Id == FuId.ClassToString && method.CallType == FuCallType.Abstract)
				return;
			WriteNewLine();
			WriteDoc(method.Documentation);
			WriteParametersAndThrowsDoc(method);
			WriteVisibility(method.Visibility);
			if (method.Id == FuId.ClassToString)
				Write("override ");
			else if (method.IsPure())
				Write("static pure ");
			else
				WriteCallType(method.CallType, "final override ");
			WriteTypeAndName(method);
			WriteParameters(method, true);
			WriteBody(method);
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			WriteNewLine();
			WriteDoc(klass.Documentation);
			if (klass.CallType == FuCallType.Sealed)
				Write("final ");
			OpenClass(klass, "", " : ");
			if (NeedsConstructor(klass)) {
				if (klass.Constructor != null) {
					WriteDoc(klass.Constructor!.Documentation);
					WriteVisibility(klass.Constructor!.Visibility);
				}
				else
					Write("private ");
				WriteLine("this()");
				OpenBlock();
				WriteConstructorBody(klass);
				CloseBlock();
			}
			else if (klass.Id == FuId.ExceptionClass) {
				Include("std.exception");
				WriteLine("mixin basicExceptionCtors;");
			}
			WriteMembers(klass, false);
			CloseBlock();
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			if (type is FuRangeType)
				WriteStaticCast(type, expr);
			else if (type is FuFloatingType && !(expr.Type is FuFloatingType))
				WriteStaticCast(type, expr);
			else if (type is FuClassType && !(type is FuArrayStorageType) && expr.Type is FuArrayStorageType) {
				base.WriteCoercedInternal(type, expr, FuPriority.Primary);
				Write("[]");
			}
			else
				base.WriteCoercedInternal(type, expr, parent);
		}

		void WriteResources(SortedDictionary<string, List<byte>> resources)
		{
			WriteNewLine();
			WriteLine("private static struct FuResource");
			OpenBlock();
			foreach ((string name, List<byte> content) in resources) {
				Write("private static immutable ubyte[] ");
				WriteResourceName(name);
				WriteLine(" = [");
				WriteChar('\t');
				WriteBytes(content);
				WriteLine(" ];");
			}
			CloseBlock();
		}

		void WriteMain(FuMethod main, string namespace_)
		{
			WriteNewLine();
			WriteType(main.Type!, true);
			if (main.Parameters.Count() == 1) {
				Write(" main(string[] args) => ");
				WriteName(main.Parent!);
				WriteLine(".main(args[1 .. $]);");
			}
			else {
				Write(" main() => ");
				if (namespace_.Length != 0) {
					Write(namespace_);
					WriteChar('.');
				}
				WriteName(main.Parent!);
				WriteLine(".main();");
			}
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.HasListInsert = false;
			this.HasListRemoveAt = false;
			this.HasQueueDequeue = false;
			this.HasStackPop = false;
			this.HasSortedDictionaryInsert = false;
			this.HasSortedDictionaryFind = false;
			this.BitConverter = false;
			OpenStringWriter();
			if (namespace_.Length != 0) {
				Write("struct ");
				WriteLine(namespace_);
				OpenBlock();
				WriteLine("static:");
			}
			WriteTopLevelNatives(program);
			WriteTypes(program);
			if (program.Resources.Count > 0)
				WriteResources(program.Resources);
			if (namespace_.Length != 0)
				CloseBlock();
			CreateFile(null, outputFile);
			if (this.HasListInsert || this.HasListRemoveAt || this.HasStackPop)
				Include("std.container.array");
			if (this.HasSortedDictionaryInsert) {
				Include("std.container.rbtree");
				Include("std.typecons");
			}
			WriteIncludes("import ", ";");
			if (this.HasListInsert) {
				WriteNewLine();
				WriteLine("private void insertInPlace(T, U...)(Array!T* arr, size_t pos, auto ref U stuff)");
				OpenBlock();
				WriteLine("arr.insertAfter((*arr)[0 .. pos], stuff);");
				CloseBlock();
			}
			if (this.HasListRemoveAt) {
				WriteNewLine();
				WriteLine("private void removeAt(T)(Array!T* arr, size_t pos, size_t count = 1)");
				OpenBlock();
				WriteLine("arr.linearRemove((*arr)[pos .. pos + count]);");
				CloseBlock();
			}
			if (this.HasQueueDequeue) {
				WriteNewLine();
				WriteLine("private T dequeue(T)(ref DList!T q)");
				OpenBlock();
				WriteLine("scope(exit) q.removeFront(); return q.front;");
				CloseBlock();
			}
			if (this.HasStackPop) {
				WriteNewLine();
				WriteLine("private T pop(T)(ref Array!T stack)");
				OpenBlock();
				WriteLine("scope(exit) stack.removeBack(); return stack.back;");
				CloseBlock();
			}
			if (this.HasSortedDictionaryFind) {
				WriteNewLine();
				WriteLine("private U find(T, U)(RedBlackTree!(Tuple!(T, U), \"a[0] < b[0]\") dict, T key)");
				OpenBlock();
				WriteLine("return dict.equalRange(tuple(key, U.init)).front[1];");
				CloseBlock();
			}
			if (this.HasSortedDictionaryInsert) {
				WriteNewLine();
				WriteLine("private void replace(T, U)(RedBlackTree!(Tuple!(T, U), \"a[0] < b[0]\") dict, T key, lazy U value)");
				OpenBlock();
				WriteLine("dict.removeKey(tuple(key, U.init));");
				WriteLine("dict.insert(tuple(key, value));");
				CloseBlock();
			}
			if (this.BitConverter) {
				WriteNewLine();
				WriteLine("private T fuBitCast(T, S)(S value)");
				OpenBlock();
				WriteLine("union U { S s; T t; };");
				WriteLine("U u = U(value);");
				WriteLine("return u.t;");
				CloseBlock();
			}
			CloseStringWriter();
			if (program.Main != null)
				WriteMain(program.Main!, namespace_);
			CloseFile();
		}
	}

	public class GenJava : GenTyped
	{

		string OutputFile = null!;

		string Namespace = null!;

		bool HasPriorityQueue;

		bool HasJsonElement;

		protected override string GetTargetName() => "Java";

		internal override void VisitLiteralLong(long value, FuPriority parent)
		{
			base.VisitLiteralLong(value, parent);
			if (value < -2147483648 || value > 2147483647)
				WriteChar('L');
		}

		internal override void VisitLiteralHex(long value)
		{
			base.VisitLiteralHex(value);
			if (value < -2147483648 || value > 2147483647)
				WriteChar('L');
		}

		protected override int GetLiteralChars() => 0x10000;

		void WriteToString(FuExpr expr, FuPriority parent)
		{
			switch (expr.Type!.Id) {
			case FuId.LongType:
				Write("Long");
				break;
			case FuId.FloatType:
				Write("Float");
				break;
			case FuId.DoubleType:
			case FuId.FloatIntType:
				Write("Double");
				break;
			case FuId.StringPtrType:
			case FuId.StringStorageType:
				expr.Accept(this, parent);
				return;
			default:
				if (expr.Type is FuIntegerType)
					Write("Integer");
				else if (expr.Type is FuClassType) {
					WritePostfix(expr, ".toString()");
					return;
				}
				else
					throw new NotImplementedException();
				break;
			}
			WriteCall(".toString", expr);
		}

		protected override void WritePrintfWidth(FuInterpolatedPart part)
		{
			if (part.Precision >= 0 && part.Argument.Type is FuIntegerType) {
				WriteChar('0');
				VisitLiteralLong(part.Precision, FuPriority.Primary);
			}
			else
				base.WritePrintfWidth(part);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			if (expr.IsToString(' '))
				WriteToString(expr.Parts[0].Argument, parent);
			else {
				Write("String.format(");
				WritePrintf(expr, false);
			}
		}

		void WriteCamelCaseNotKeyword(string name)
		{
			WriteCamelCase(name);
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
				WriteChar('_');
				break;
			default:
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType:
				Write(symbol.Name);
				break;
			case FuConst konst:
				WriteUppercaseConstName(konst);
				break;
			case FuVar:
				if (symbol.Parent is FuForeach forEach && forEach.Count() == 2) {
					FuVar element = forEach.GetVar();
					WriteCamelCaseNotKeyword(element.Name);
					Write(symbol == element ? ".getKey()" : ".getValue()");
				}
				else
					WriteCamelCaseNotKeyword(symbol.Name);
				break;
			case FuMember:
				WriteCamelCaseNotKeyword(symbol.Name);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void WriteVisibility(FuVisibility visibility)
		{
			switch (visibility) {
			case FuVisibility.Private:
				Write("private ");
				break;
			case FuVisibility.Internal:
				break;
			case FuVisibility.Protected:
				Write("protected ");
				break;
			case FuVisibility.Public:
				Write("public ");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override FuId GetTypeId(FuType type, bool promote)
		{
			FuId id = base.GetTypeId(type, promote);
			switch (id) {
			case FuId.ByteRange:
				return FuId.SByteRange;
			case FuId.UShortRange:
				return FuId.IntType;
			default:
				return id;
			}
		}

		static bool IsJavaEnum(FuEnum enu)
		{
			for (FuSymbol? symbol = enu.First; symbol != null; symbol = symbol!.Next) {
				if (symbol is FuConst konst && !(konst.Value is FuImplicitEnumValue))
					return false;
			}
			return true;
		}

		void WriteCollectionType(string name, FuType elementType)
		{
			Include("java.util." + name);
			Write(name);
			WriteChar('<');
			WriteJavaType(elementType, false, true);
			WriteChar('>');
		}

		void WriteDictType(string name, FuClassType dict)
		{
			Write(name);
			WriteChar('<');
			WriteJavaType(dict.GetKeyType(), false, true);
			Write(", ");
			WriteJavaType(dict.GetValueType(), false, true);
			WriteChar('>');
		}

		void WriteJavaType(FuType type, bool promote, bool needClass)
		{
			switch (type) {
			case FuNumericType:
				switch (GetTypeId(type, promote)) {
				case FuId.SByteRange:
					Write(needClass ? "Byte" : "byte");
					break;
				case FuId.ShortRange:
					Write(needClass ? "Short" : "short");
					break;
				case FuId.IntType:
				case FuId.NIntType:
					Write(needClass ? "Integer" : "int");
					break;
				case FuId.LongType:
					Write(needClass ? "Long" : "long");
					break;
				case FuId.FloatType:
					Write(needClass ? "Float" : "float");
					break;
				case FuId.DoubleType:
					Write(needClass ? "Double" : "double");
					break;
				default:
					throw new NotImplementedException();
				}
				break;
			case FuEnum enu:
				Write(enu.Id == FuId.BoolType ? needClass ? "Boolean" : "boolean" : IsJavaEnum(enu) ? enu.Name : needClass ? "Integer" : "int");
				break;
			case FuClassType klass:
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Write("String");
					break;
				case FuId.ArrayPtrClass:
				case FuId.ArrayStorageClass:
					WriteType(klass.GetElementType(), false);
					Write("[]");
					break;
				case FuId.ListClass:
					WriteCollectionType("ArrayList", klass.GetElementType());
					break;
				case FuId.QueueClass:
					WriteCollectionType("ArrayDeque", klass.GetElementType());
					break;
				case FuId.StackClass:
					WriteCollectionType("Stack", klass.GetElementType());
					break;
				case FuId.PriorityQueueClass:
					this.HasPriorityQueue = true;
					Include("java.util.PriorityQueue");
					Write("PriorityQueue<FuPriorityQueueEntry<");
					WriteJavaType(klass.TypeArg0!, false, true);
					Write(", ");
					WriteJavaType(klass.TypeArg1!, false, true);
					Write(">>");
					break;
				case FuId.HashSetClass:
					WriteCollectionType("HashSet", klass.GetElementType());
					break;
				case FuId.SortedSetClass:
					WriteCollectionType("TreeSet", klass.GetElementType());
					break;
				case FuId.DictionaryClass:
					Include("java.util.HashMap");
					WriteDictType("HashMap", klass);
					break;
				case FuId.SortedDictionaryClass:
					Include("java.util.TreeMap");
					WriteDictType("TreeMap", klass);
					break;
				case FuId.OrderedDictionaryClass:
					Include("java.util.LinkedHashMap");
					WriteDictType("LinkedHashMap", klass);
					break;
				case FuId.TextWriterClass:
					Write("Appendable");
					break;
				case FuId.StringWriterClass:
					Include("java.io.StringWriter");
					Write("StringWriter");
					break;
				case FuId.RegexClass:
					Include("java.util.regex.Pattern");
					Write("Pattern");
					break;
				case FuId.MatchClass:
					Include("java.util.regex.Matcher");
					Write("Matcher");
					break;
				case FuId.LockClass:
					Write("Object");
					break;
				default:
					Write(klass.Class.Name);
					break;
				}
				break;
			default:
				Write(type.Name);
				break;
			}
		}

		protected override void WriteType(FuType type, bool promote)
		{
			WriteJavaType(type, promote, false);
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			Write("new ");
			WriteType(klass, false);
			Write("()");
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource.getByteArray(");
			VisitLiteralString(name);
			Write(", ");
			VisitLiteralLong(length, FuPriority.Argument);
			WriteChar(')');
		}

		static bool IsUnsignedByte(FuType type) => type.Id == FuId.ByteRange && type is FuRangeType range && range.Max > 127;

		static bool IsUnsignedByteIndexing(FuExpr expr) => expr.IsIndexing() && IsUnsignedByte(expr.Type!);

		void WriteIndexingInternal(FuBinaryExpr expr)
		{
			if (expr.Left.Type!.IsArray())
				base.WriteIndexingExpr(expr, FuPriority.And);
			else
				WriteMethodCall(expr.Left, "get", expr.Right!);
		}

		internal override void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent)
		{
			if ((expr.Op == FuToken.Increment || expr.Op == FuToken.Decrement) && IsUnsignedByteIndexing(expr.Inner!)) {
				if (parent > FuPriority.And)
					WriteChar('(');
				Write(expr.Op == FuToken.Increment ? "++" : "--");
				FuBinaryExpr indexing = (FuBinaryExpr) expr.Inner!;
				WriteIndexingInternal(indexing);
				if (parent != FuPriority.Statement)
					Write(" & 0xff");
				if (parent > FuPriority.And)
					WriteChar(')');
			}
			else
				base.VisitPrefixExpr(expr, parent);
		}

		internal override void VisitPostfixExpr(FuPostfixExpr expr, FuPriority parent)
		{
			if ((expr.Op == FuToken.Increment || expr.Op == FuToken.Decrement) && IsUnsignedByteIndexing(expr.Inner!)) {
				if (parent > FuPriority.And)
					WriteChar('(');
				FuBinaryExpr indexing = (FuBinaryExpr) expr.Inner!;
				WriteIndexingInternal(indexing);
				Write(expr.Op == FuToken.Increment ? "++" : "--");
				if (parent != FuPriority.Statement)
					Write(" & 0xff");
				if (parent > FuPriority.And)
					WriteChar(')');
			}
			else
				base.VisitPostfixExpr(expr, parent);
		}

		void WriteSByteLiteral(FuLiteralLong literal)
		{
			if (literal.Value >= 0x80)
				Write("(byte) ");
			literal.Accept(this, FuPriority.Primary);
		}

		static bool IsCollectionIndexing(FuExpr expr) => expr is FuBinaryExpr binary && binary.Op == FuToken.LeftBracket && !binary.Left.Type!.IsArray() && !(binary.Left.Type is FuStringType);

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if ((left == null || left!.Type is FuStringType) && right.Type is FuStringType) {
				if (not)
					WriteChar('!');
				WriteExprOrSwitchValue(left == null, left!, FuPriority.Primary);
				WriteCall(".equals", right);
			}
			else if (left == null)
				base.WriteEqual(left, right, parent, not);
			else if (IsUnsignedByteIndexing(left!) && right is FuLiteralLong rightLiteral && rightLiteral.Type!.Id == FuId.ByteRange) {
				if (parent > FuPriority.Equality)
					WriteChar('(');
				FuBinaryExpr indexing = (FuBinaryExpr) left!;
				WriteIndexingInternal(indexing);
				Write(GetEqOp(not));
				WriteSByteLiteral(rightLiteral);
				if (parent > FuPriority.Equality)
					WriteChar(')');
			}
			else {
				if (left!.Type is FuNumericType && IsCollectionIndexing(left!) && IsCollectionIndexing(right))
					WriteStaticCastType(left!.Type!);
				base.WriteEqual(left, right, parent, not);
			}
		}

		protected override void WriteCoercedLiteral(FuType? type, FuExpr expr)
		{
			if (IsUnsignedByte(type!)) {
				FuLiteralLong literal = (FuLiteralLong) expr;
				WriteSByteLiteral(literal);
			}
			else
				base.WriteCoercedLiteral(type, expr);
		}

		protected override void WriteRel(FuBinaryExpr expr, FuPriority parent, string op)
		{
			if (expr.Left.Type is FuEnum enu && IsJavaEnum(enu)) {
				if (parent > FuPriority.CondAnd)
					WriteChar('(');
				WriteMethodCall(expr.Left, "compareTo", expr.Right!);
				Write(op);
				WriteChar('0');
				if (parent > FuPriority.CondAnd)
					WriteChar(')');
			}
			else
				base.WriteRel(expr, parent, op);
		}

		protected override void WriteAnd(FuBinaryExpr expr, FuPriority parent)
		{
			if (IsUnsignedByteIndexing(expr.Left) && expr.Right is FuLiteralLong rightLiteral) {
				if (parent > FuPriority.CondAnd && parent != FuPriority.And)
					WriteChar('(');
				FuBinaryExpr indexing = (FuBinaryExpr) expr.Left;
				WriteIndexingInternal(indexing);
				Write(" & ");
				VisitLiteralLong(0xff & rightLiteral.Value, FuPriority.And);
				if (parent > FuPriority.CondAnd && parent != FuPriority.And)
					WriteChar(')');
			}
			else
				base.WriteAnd(expr, parent);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WritePostfix(expr, ".length()");
		}

		protected override void WriteCharAt(FuBinaryExpr expr)
		{
			WriteMethodCall(expr.Left, "charAt", expr.Right!);
		}

		static bool IsForeachUnsignedBytes(FuSymbolReference expr)
		{
			if (expr.Symbol!.Parent is FuForeach loop) {
				FuClassType klass = (FuClassType) loop.Collection.Type!;
				if (klass.Class.Id == FuId.StringClass)
					return false;
				FuType elementType = expr.Symbol == loop.First ? klass.GetElementType() : klass.GetValueType();
				return IsUnsignedByte(elementType);
			}
			return false;
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Write("System.err");
				break;
			case FuId.ConsoleOut:
				Write("System.out");
				break;
			case FuId.ListCount:
			case FuId.QueueCount:
			case FuId.StackCount:
			case FuId.PriorityQueueCount:
			case FuId.HashSetCount:
			case FuId.SortedSetCount:
			case FuId.DictionaryCount:
			case FuId.SortedDictionaryCount:
			case FuId.OrderedDictionaryCount:
				expr.Left!.Accept(this, FuPriority.Primary);
				WriteMemberOp(expr.Left!, expr);
				Write("size()");
				break;
			case FuId.MathNaN:
				Write("Float.NaN");
				break;
			case FuId.MathNegativeInfinity:
				Write("Float.NEGATIVE_INFINITY");
				break;
			case FuId.MathPositiveInfinity:
				Write("Float.POSITIVE_INFINITY");
				break;
			default:
				if (WriteJavaMatchProperty(expr, parent))
					break;
				if (IsForeachUnsignedBytes(expr)) {
					if (parent > FuPriority.And)
						WriteChar('(');
					base.VisitSymbolReference(expr, FuPriority.And);
					Write(" & 0xff");
					if (parent > FuPriority.And)
						WriteChar(')');
				}
				else
					base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		void WriteArrayBinarySearchFill(FuExpr obj, string method, List<FuExpr> args)
		{
			Include("java.util.Arrays");
			Write("Arrays.");
			Write(method);
			WriteChar('(');
			obj.Accept(this, FuPriority.Argument);
			Write(", ");
			if (args.Count == 3) {
				WriteStartEnd(args[1], args[2]);
				Write(", ");
			}
			WriteNotPromoted(obj.Type!.AsClassType().GetElementType(), args[0]);
			WriteChar(')');
		}

		void WriteMethodCallNoArgs(FuExpr obj, string method)
		{
			obj.Accept(this, FuPriority.Primary);
			WriteChar('.');
			Write(method);
			Write("()");
		}

		void WriteCollectionGet(FuExpr obj, string method, FuPriority parent)
		{
			if (IsUnsignedByte(obj.Type!.AsClassType().GetElementType())) {
				if (parent > FuPriority.And)
					WriteChar('(');
				WriteMethodCallNoArgs(obj, method);
				Write(" & 0xff");
				if (parent > FuPriority.And)
					WriteChar(')');
			}
			else
				WriteMethodCallNoArgs(obj, method);
		}

		void WriteWrite(FuMethod method, List<FuExpr> args, bool newLine)
		{
			if (args.Count == 1 && args[0] is FuInterpolatedString interpolated) {
				Write(".format(");
				WritePrintf(interpolated, newLine);
			}
			else {
				Write(".print");
				if (newLine)
					Write("ln");
				WriteCoercedArgsInParentheses(method, args);
			}
		}

		void WriteCompileRegex(List<FuExpr> args, int argIndex)
		{
			Include("java.util.regex.Pattern");
			Write("Pattern.compile(");
			args[argIndex].Accept(this, FuPriority.Argument);
			WriteRegexOptions(args, ", ", " | ", "", "Pattern.CASE_INSENSITIVE", "Pattern.MULTILINE", "Pattern.DOTALL");
			WriteChar(')');
		}

		void WriteMathIs(string name, FuExpr arg)
		{
			WriteJavaType(arg.Type!, true, true);
			Write(".is");
			WriteCall(name, arg);
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.StringContains:
			case FuId.StringEndsWith:
			case FuId.StringIndexOf:
			case FuId.StringLastIndexOf:
			case FuId.StringReplace:
			case FuId.StringStartsWith:
			case FuId.ListClear:
			case FuId.ListContains:
			case FuId.ListIndexOf:
			case FuId.QueueClear:
			case FuId.StackClear:
			case FuId.PriorityQueueClear:
			case FuId.HashSetClear:
			case FuId.HashSetRemove:
			case FuId.SortedSetClear:
			case FuId.SortedSetRemove:
			case FuId.DictionaryClear:
			case FuId.DictionaryContainsKey:
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryClear:
			case FuId.SortedDictionaryContainsKey:
			case FuId.SortedDictionaryRemove:
			case FuId.OrderedDictionaryClear:
			case FuId.OrderedDictionaryContainsKey:
			case FuId.OrderedDictionaryRemove:
			case FuId.TextWriterFlush:
			case FuId.StringWriterToString:
			case FuId.MathAbs:
			case FuId.MathMax:
			case FuId.MathMin:
				if (obj != null) {
					if (IsReferenceTo(obj!, FuId.BasePtr))
						Write("super");
					else
						obj!.Accept(this, FuPriority.Primary);
					WriteChar('.');
				}
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				args[0].Accept(this, parent);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				FuEnum enu = (FuEnum) obj!.Type!;
				if (IsJavaEnum(enu))
					WritePostfix(obj!, ".ordinal()");
				else
					obj!.Accept(this, parent);
				break;
			case FuId.DoubleTryParse:
				Include("java.util.function.DoubleSupplier");
				Write("!Double.isNaN(");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ((DoubleSupplier) () -> { try { return Double.parseDouble(");
				args[0].Accept(this, FuPriority.Argument);
				Write("); } catch (NumberFormatException e) { return Double.NaN; } }).getAsDouble())");
				break;
			case FuId.StringSubstring:
				WritePostfix(obj!, ".substring(");
				args[0].Accept(this, FuPriority.Argument);
				if (args.Count == 2) {
					Write(", ");
					WriteAdd(args[0], args[1]);
				}
				WriteChar(')');
				break;
			case FuId.StringToLower:
				WritePostfix(obj!, ".toLowerCase()");
				break;
			case FuId.StringToUpper:
				WritePostfix(obj!, ".toUpperCase()");
				break;
			case FuId.ArrayBinarySearchAll:
			case FuId.ArrayBinarySearchPart:
				WriteArrayBinarySearchFill(obj!, "binarySearch", args);
				break;
			case FuId.ArrayCopyTo:
				Write("System.arraycopy(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteCoercedArgs(method, args);
				WriteChar(')');
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				WriteArrayBinarySearchFill(obj!, "fill", args);
				break;
			case FuId.ArraySortAll:
				Include("java.util.Arrays");
				WriteCall("Arrays.sort", obj!);
				break;
			case FuId.ArraySortPart:
				Include("java.util.Arrays");
				Write("Arrays.sort(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteStartEnd(args[0], args[1]);
				WriteChar(')');
				break;
			case FuId.ListAdd:
			case FuId.QueueEnqueue:
			case FuId.HashSetAdd:
			case FuId.SortedSetAdd:
				WriteListAdd(obj!, "add", args);
				break;
			case FuId.ListAddRange:
				WriteMethodCall(obj!, "addAll", args[0]);
				break;
			case FuId.ListAll:
				WriteMethodCall(obj!, "stream().allMatch", args[0]);
				break;
			case FuId.ListAny:
				WriteMethodCall(obj!, "stream().anyMatch", args[0]);
				break;
			case FuId.ListCopyTo:
				Write("for (int _i = 0; _i < ");
				args[3].Accept(this, FuPriority.Rel);
				WriteLine("; _i++)");
				Write("\t");
				args[1].Accept(this, FuPriority.Primary);
				WriteChar('[');
				StartAdd(args[2]);
				Write("_i] = ");
				WritePostfix(obj!, ".get(");
				StartAdd(args[0]);
				Write("_i)");
				break;
			case FuId.ListInsert:
				WriteListInsert(obj!, "add", args);
				break;
			case FuId.ListLast:
				WritePostfix(obj!, ".get(");
				WritePostfix(obj!, ".size() - 1)");
				break;
			case FuId.ListRemoveAt:
				WriteMethodCall(obj!, "remove", args[0]);
				break;
			case FuId.ListRemoveRange:
				WritePostfix(obj!, ".subList(");
				WriteStartEnd(args[0], args[1]);
				Write(").clear()");
				break;
			case FuId.ListSortAll:
				WritePostfix(obj!, ".sort(null)");
				break;
			case FuId.ListSortPart:
				WritePostfix(obj!, ".subList(");
				WriteStartEnd(args[0], args[1]);
				Write(").sort(null)");
				break;
			case FuId.QueueDequeue:
				WriteCollectionGet(obj!, "remove", parent);
				break;
			case FuId.QueuePeek:
				WriteCollectionGet(obj!, "element", parent);
				break;
			case FuId.StackPeek:
				WriteCollectionGet(obj!, "peek", parent);
				break;
			case FuId.StackPop:
				WriteCollectionGet(obj!, "pop", parent);
				break;
			case FuId.StackPush:
				WriteListAdd(obj!, "push", args);
				break;
			case FuId.PriorityQueueDequeue:
				WriteCollectionGet(obj!, "remove().get", parent);
				break;
			case FuId.PriorityQueueEnqueue:
				WritePostfix(obj!, ".add(new FuPriorityQueueEntry(");
				WriteNotPromoted(obj!.Type!.AsClassType().GetElementType(), args[0]);
				Write(", ");
				args[1].Accept(this, FuPriority.Argument);
				Write("))");
				break;
			case FuId.PriorityQueuePeek:
				WriteCollectionGet(obj!, "element().get", parent);
				break;
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
				WriteListAdd(obj!, "contains", args);
				break;
			case FuId.DictionaryAdd:
				WritePostfix(obj!, ".put(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				WriteNewStorage(obj!.Type!.AsClassType().GetValueType());
				WriteChar(')');
				break;
			case FuId.TextWriterWrite:
				if (IsConsoleStream(obj!)) {
					obj!.Accept(this, FuPriority.Primary);
					WriteWrite(method, args, false);
				}
				else if (obj!.Type!.AsClassType().Class.Id == FuId.StringWriterClass) {
					WritePostfix(obj!, ".append(");
					WriteToString(args[0], FuPriority.Argument);
					WriteChar(')');
				}
				else {
					Write("try { ");
					WritePostfix(obj!, ".append(");
					WriteToString(args[0], FuPriority.Argument);
					Include("java.io.IOException");
					Write("); } catch (IOException e) { throw new RuntimeException(e); }");
				}
				break;
			case FuId.TextWriterWriteChar:
				if (IsConsoleStream(obj!))
					WriteCharMethodCall(obj!, "print", args[0]);
				else if (obj!.Type!.AsClassType().Class.Id == FuId.StringWriterClass)
					WriteCharMethodCall(obj!, "append", args[0]);
				else {
					Write("try { ");
					WriteCharMethodCall(obj!, "append", args[0]);
					Include("java.io.IOException");
					Write("; } catch (IOException e) { throw new RuntimeException(e); }");
				}
				break;
			case FuId.TextWriterWriteCodePoint:
				if (IsConsoleStream(obj!)) {
					WriteMethodCall(obj!, "print(Character.toChars", args[0]);
					WriteChar(')');
				}
				else if (obj!.Type!.AsClassType().Class.Id == FuId.StringWriterClass) {
					WriteMethodCall(obj!, "append(Character.toString", args[0]);
					WriteChar(')');
				}
				else {
					Write("try { ");
					WriteMethodCall(obj!, "append(Character.toString", args[0]);
					Include("java.io.IOException");
					Write("); } catch (IOException e) { throw new RuntimeException(e); }");
				}
				break;
			case FuId.TextWriterWriteLine:
				if (IsConsoleStream(obj!)) {
					obj!.Accept(this, FuPriority.Primary);
					WriteWrite(method, args, true);
				}
				else {
					Write("try { ");
					WritePostfix(obj!, ".append(");
					if (args.Count == 0)
						Write("'\\n'");
					else if (args[0] is FuInterpolatedString interpolated) {
						Write("String.format(");
						WritePrintf(interpolated, true);
					}
					else {
						WriteToString(args[0], FuPriority.Argument);
						Write(").append('\\n'");
					}
					Include("java.io.IOException");
					Write("); } catch (IOException e) { throw new RuntimeException(e); }");
				}
				break;
			case FuId.StringWriterClear:
				WritePostfix(obj!, ".getBuffer().setLength(0)");
				break;
			case FuId.ConsoleReadLine:
				Include("java.util.Scanner");
				Write("new Scanner(System.in).nextLine()");
				break;
			case FuId.ConsoleWrite:
				Write("System.out");
				WriteWrite(method, args, false);
				break;
			case FuId.ConsoleWriteLine:
				Write("System.out");
				WriteWrite(method, args, true);
				break;
			case FuId.BitConverterInt32BitsToSingle:
				WriteCall("Float.intBitsToFloat", args[0]);
				break;
			case FuId.BitConverterInt64BitsToDouble:
				WriteCall("Double.longBitsToDouble", args[0]);
				break;
			case FuId.BitConverterSingleToInt32Bits:
				WriteCall("Float.floatToIntBits", args[0]);
				break;
			case FuId.BitConverterDoubleToInt64Bits:
				WriteCall("Double.doubleToLongBits", args[0]);
				break;
			case FuId.ConvertToBase64String:
				Include("java.util.Base64");
				if (IsWholeArray(args[0], args[1], args[2]))
					WriteCall("Base64.getEncoder().encodeToString", args[0]);
				else {
					Include("java.nio.ByteBuffer");
					WriteCall("new String(Base64.getEncoder().encode(ByteBuffer.wrap", args[0], args[1], args[2]);
					Write(").array())");
				}
				break;
			case FuId.UTF8GetByteCount:
				Include("java.nio.charset.StandardCharsets");
				WritePostfix(args[0], ".getBytes(StandardCharsets.UTF_8).length");
				break;
			case FuId.UTF8GetBytesAlloc:
				Include("java.nio.charset.StandardCharsets");
				WritePostfix(args[0], ".getBytes(StandardCharsets.UTF_8)");
				break;
			case FuId.UTF8GetBytesCopy:
				Include("java.nio.ByteBuffer");
				Include("java.nio.CharBuffer");
				Include("java.nio.charset.StandardCharsets");
				Write("StandardCharsets.UTF_8.newEncoder().encode(CharBuffer.wrap(");
				args[0].Accept(this, FuPriority.Argument);
				Write("), ByteBuffer.wrap(");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				Write(", ");
				WritePostfix(args[1], ".length");
				if (!args[2].IsLiteralZero()) {
					Write(" - ");
					args[2].Accept(this, FuPriority.Mul);
				}
				Write("), true)");
				break;
			case FuId.UTF8GetString:
				Include("java.nio.charset.StandardCharsets");
				Write("new String(");
				WriteCoercedArgs(method, args);
				Write(", StandardCharsets.UTF_8)");
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				WriteCall("System.getenv", args[0]);
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Write("System.currentTimeMillis()");
				break;
			case FuId.RegexCompile:
				WriteCompileRegex(args, 0);
				break;
			case FuId.RegexEscape:
				Include("java.util.regex.Pattern");
				WriteCall("Pattern.quote", args[0]);
				break;
			case FuId.RegexIsMatchStr:
				WriteCompileRegex(args, 1);
				WriteCall(".matcher", args[0]);
				Write(".find()");
				break;
			case FuId.RegexIsMatchRegex:
				WriteMethodCall(obj!, "matcher", args[0]);
				Write(".find()");
				break;
			case FuId.MatchFindStr:
			case FuId.MatchFindRegex:
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ");
				if (method.Id == FuId.MatchFindStr)
					WriteCompileRegex(args, 1);
				else
					args[1].Accept(this, FuPriority.Primary);
				WriteCall(".matcher", args[0]);
				Write(").find()");
				break;
			case FuId.MatchGetCapture:
				WriteMethodCall(obj!, "group", args[0]);
				break;
			case FuId.JsonElementParse:
			case FuId.JsonElementIsObject:
			case FuId.JsonElementIsArray:
			case FuId.JsonElementIsString:
			case FuId.JsonElementIsNumber:
			case FuId.JsonElementIsBoolean:
			case FuId.JsonElementIsNull:
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				this.HasJsonElement = true;
				obj!.Accept(this, FuPriority.Primary);
				WriteChar('.');
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.MathMethod:
			case FuId.MathSqrt:
				if (type.Id == FuId.FloatType)
					Write("(float) ");
				Write("Math.");
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.MathCeiling:
				WriteCall("Math.ceil", args[0]);
				break;
			case FuId.MathClamp:
				Write("Math.min(Math.max(");
				WriteClampAsMinMax(args);
				break;
			case FuId.MathFusedMultiplyAdd:
				WriteCall("Math.fma", args[0], args[1], args[2]);
				break;
			case FuId.MathIsFinite:
				WriteMathIs("Finite", args[0]);
				break;
			case FuId.MathIsInfinity:
				WriteMathIs("Infinite", args[0]);
				break;
			case FuId.MathIsNaN:
				WriteMathIs("NaN", args[0]);
				break;
			case FuId.MathLog2:
				if (type.Id == FuId.FloatType) {
					Write("(float) ");
					parent = FuPriority.Primary;
				}
				if (parent > FuPriority.Mul)
					WriteChar('(');
				WriteCall("Math.log", args[0]);
				Write(" * 1.4426950408889635");
				if (parent > FuPriority.Mul)
					WriteChar(')');
				break;
			case FuId.MathRound:
				WriteCall("Math.rint", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			if (parent != FuPriority.Assign && IsUnsignedByte(expr.Type!)) {
				if (parent > FuPriority.And)
					WriteChar('(');
				WriteIndexingInternal(expr);
				Write(" & 0xff");
				if (parent > FuPriority.And)
					WriteChar(')');
			}
			else
				WriteIndexingInternal(expr);
		}

		protected override bool IsPromoted(FuExpr expr) => base.IsPromoted(expr) || IsUnsignedByteIndexing(expr);

		protected override void WriteAssignRight(FuBinaryExpr expr)
		{
			if (!IsUnsignedByteIndexing(expr.Left) && expr.Right is FuBinaryExpr rightBinary && rightBinary.HasSideEffect() && IsUnsignedByte(expr.Right!.Type!)) {
				WriteChar('(');
				base.WriteAssignRight(expr);
				Write(") & 0xff");
			}
			else
				base.WriteAssignRight(expr);
		}

		protected override void WriteAssign(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left is FuBinaryExpr indexing && indexing.Op == FuToken.LeftBracket && indexing.Left.Type is FuClassType klass && !klass.IsArray()) {
				WritePostfix(indexing.Left, klass.Class.Id == FuId.ListClass ? ".set(" : ".put(");
				indexing.Right!.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteNotPromoted(expr.Type!, expr.Right!);
				WriteChar(')');
			}
			else
				base.WriteAssign(expr, parent);
		}

		protected override string GetIsOperator() => " instanceof ";

		protected override void WriteVar(FuNamedValue def)
		{
			if (def.Type!.IsFinal() && !def.IsAssignableStorage())
				Write("final ");
			base.WriteVar(def);
		}

		protected override bool HasInitCode(FuNamedValue def) => (def.Type is FuArrayStorageType && def.Type!.GetStorageType() is FuStorageType) || base.HasInitCode(def);

		protected override void WriteInitCode(FuNamedValue def)
		{
			if (!HasInitCode(def))
				return;
			if (def.Type is FuArrayStorageType array) {
				int nesting = 0;
				while (array.GetElementType() is FuArrayStorageType innerArray) {
					OpenLoop("int", nesting++, array.Length);
					array = innerArray;
				}
				OpenLoop("int", nesting++, array.Length);
				WriteArrayElement(def, nesting);
				Write(" = ");
				FuStorageType storage = (FuStorageType) array.GetElementType();
				WriteNew(storage, FuPriority.Argument);
				WriteCharLine(';');
				while (--nesting >= 0)
					CloseBlock();
			}
			else
				base.WriteInitCode(def);
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			WriteName(expr.First!);
			Write(" -> ");
			expr.Body.Accept(this, FuPriority.Statement);
		}

		protected override void WriteTryParseStatement(FuCallExpr call, FuStatement? onParsed, FuStatement? onFailure)
		{
			Write("try ");
			OpenBlock();
			call.Method.Left!.Accept(this, FuPriority.Assign);
			Write(" = ");
			switch (call.Method.Symbol!.Id) {
			case FuId.IntTryParse:
			case FuId.NIntTryParse:
				Write("Integer.parseInt");
				break;
			case FuId.LongTryParse:
				Write("Long.parseLong");
				break;
			case FuId.FloatTryParse:
				Write("Float.parseFloat");
				break;
			case FuId.DoubleTryParse:
				Write("Double.parseDouble");
				break;
			default:
				throw new NotImplementedException();
			}
			WriteInParentheses(call.Arguments);
			EndStatement();
			EndTryParse(call, onParsed, "catch (NumberFormatException e_) ", onFailure);
		}

		internal override void VisitExpr(FuExpr statement)
		{
			if (!TryWriteTryParse(statement, null, null))
				base.VisitExpr(statement);
		}

		protected override void DefineIsVar(FuBinaryExpr binary)
		{
		}

		protected override void WriteAssert(FuAssert statement)
		{
			if (statement.CompletesNormally()) {
				Write("assert ");
				statement.Cond.Accept(this, FuPriority.Argument);
				if (statement.Message != null) {
					Write(" : ");
					statement.Message!.Accept(this, FuPriority.Argument);
				}
			}
			else {
				Write("throw new AssertionError(");
				if (statement.Message != null)
					statement.Message!.Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
			WriteCharLine(';');
		}

		protected override void StartBreakGoto()
		{
			Write("break fuswitch");
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("for (");
			FuClassType klass = (FuClassType) statement.Collection.Type!;
			switch (klass.Class.Id) {
			case FuId.StringClass:
				Write("int _i = 0; _i < ");
				WriteStringLength(statement.Collection);
				Write("; _i++) ");
				OpenBlock();
				WriteTypeAndName(statement.GetVar());
				Write(" = ");
				statement.Collection.Accept(this, FuPriority.Primary);
				WriteLine(".charAt(_i);");
				FlattenBlock(statement.Body);
				CloseBlock();
				return;
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
			case FuId.OrderedDictionaryClass:
				Include("java.util.Map");
				WriteDictType("Map.Entry", klass);
				WriteChar(' ');
				Write(statement.GetVar().Name);
				Write(" : ");
				WritePostfix(statement.Collection, ".entrySet()");
				break;
			default:
				WriteTypeAndName(statement.GetVar());
				Write(" : ");
				statement.Collection.Accept(this, FuPriority.Argument);
				break;
			}
			WriteChar(')');
			WriteChild(statement.Body);
		}

		internal override void VisitIf(FuIf statement)
		{
			if (!TryWriteIfTryParse(statement))
				base.VisitIf(statement);
		}

		internal override void VisitLock(FuLock statement)
		{
			WriteCall("synchronized ", statement.Lock);
			WriteChild(statement.Body);
		}

		internal override void VisitReturn(FuReturn statement)
		{
			if (statement.Value != null && this.CurrentMethod!.Id == FuId.Main) {
				if (!statement.Value!.IsLiteralZero()) {
					EnsureChildBlock();
					Write("System.exit(");
					statement.Value!.Accept(this, FuPriority.Argument);
					WriteLine(");");
				}
				WriteLine("return;");
			}
			else
				base.VisitReturn(statement);
		}

		protected override void WriteSwitchValue(FuExpr expr)
		{
			if (IsUnsignedByteIndexing(expr)) {
				FuBinaryExpr indexing = (FuBinaryExpr) expr;
				WriteIndexingInternal(indexing);
			}
			else
				base.WriteSwitchValue(expr);
		}

		protected override void WriteSwitchCaseValue(FuSwitch statement, FuExpr value)
		{
			if (value is FuSymbolReference symbol) {
				if (symbol.Symbol!.Parent is FuEnum enu && IsJavaEnum(enu)) {
					WriteUppercaseWithUnderscores(symbol.Name);
					return;
				}
				if (symbol.Symbol is FuClass klass) {
					Write(klass.Name);
					Write(" _");
					return;
				}
			}
			base.WriteSwitchCaseValue(statement, value);
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			if (!statement.IsTypeMatching() && statement.HasWhen()) {
				if (statement.Cases.Exists(kase => FuSwitch.HasEarlyBreakAndContinue(kase.Body)) || FuSwitch.HasEarlyBreakAndContinue(statement.DefaultBody)) {
					WriteSwitchLabel(statement);
					WriteSwitchAsIfs(statement, false);
				}
				else
					WriteSwitchAsIfs(statement, true);
			}
			else
				base.VisitSwitch(statement);
		}

		void CreateJavaFile(string className)
		{
			CreateFile(this.OutputFile, className + ".java");
			if (this.Namespace.Length != 0) {
				Write("package ");
				Write(this.Namespace);
				WriteCharLine(';');
			}
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			WriteDoc(konst.Documentation);
			Write("int ");
			WriteUppercaseWithUnderscores(konst.Name);
			Write(" = ");
			if (konst.Value is FuImplicitEnumValue imp)
				VisitLiteralLong(imp.Value, FuPriority.Primary);
			else
				konst.Value!.Accept(this, FuPriority.Argument);
			WriteCharLine(';');
		}

		protected override void WriteEnum(FuEnum enu)
		{
			CreateJavaFile(enu.Name);
			WriteNewLine();
			WriteDoc(enu.Documentation);
			WritePublic(enu);
			bool javaEnum = IsJavaEnum(enu);
			Write(javaEnum ? "enum " : "interface ");
			WriteLine(enu.Name);
			OpenBlock();
			if (javaEnum) {
				for (FuSymbol? symbol = enu.GetFirstValue();;) {
					WriteDoc(symbol!.Documentation);
					WriteUppercaseWithUnderscores(symbol!.Name);
					symbol = symbol!.Next;
					if (symbol == null)
						break;
					WriteCharLine(',');
				}
				WriteNewLine();
			}
			else
				enu.AcceptValues(this);
			CloseBlock();
			CloseFile();
		}

		void WriteSignature(FuMethod method, int paramCount)
		{
			WriteNewLine();
			WriteMethodDoc(method);
			WriteVisibility(method.Visibility);
			switch (method.CallType) {
			case FuCallType.Static:
				Write("static ");
				break;
			case FuCallType.Virtual:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Override:
				Write("@Override ");
				break;
			case FuCallType.Normal:
				if (method.Visibility != FuVisibility.Private)
					Write("final ");
				break;
			case FuCallType.Sealed:
				Write("final @Override ");
				break;
			default:
				throw new NotImplementedException();
			}
			if (method.Id == FuId.Main)
				Write("void main");
			else
				WriteTypeAndName(method);
			WriteChar('(');
			if (method.Id == FuId.Main && paramCount == 0)
				Write("String[] args");
			else {
				FuVar param = method.FirstParameter()!;
				for (int i = 0; i < paramCount; i++) {
					if (i > 0)
						Write(", ");
					WriteTypeAndName(param);
					param = param.NextVar()!;
				}
			}
			WriteChar(')');
			string separator = " throws ";
			foreach (FuSymbolReference exception in method.Throws) {
				Write(separator);
				WriteExceptionClass(exception.Symbol!);
				separator = ", ";
			}
		}

		void WriteOverloads(FuMethod method, int paramCount)
		{
			if (paramCount + 1 < method.GetParametersCount())
				WriteOverloads(method, paramCount + 1);
			WriteSignature(method, paramCount);
			WriteNewLine();
			OpenBlock();
			if (method.Type!.Id != FuId.VoidType)
				Write("return ");
			WriteName(method);
			WriteChar('(');
			FuVar param = method.FirstParameter()!;
			for (int i = 0; i < paramCount; i++) {
				WriteName(param);
				Write(", ");
				param = param.NextVar()!;
			}
			WriteCoerced(param.Type!, param.Value!, FuPriority.Argument);
			WriteLine(");");
			CloseBlock();
		}

		protected override void WriteConst(FuConst konst)
		{
			WriteNewLine();
			WriteDoc(konst.Documentation);
			WriteVisibility(konst.Visibility);
			Write("static final ");
			WriteTypeAndName(konst);
			Write(" = ");
			WriteCoercedExpr(konst.Type!, konst.Value!);
			WriteCharLine(';');
		}

		protected override void WriteField(FuField field)
		{
			WriteDoc(field.Documentation);
			WriteVisibility(field.Visibility);
			WriteVar(field);
			WriteCharLine(';');
		}

		protected override void WriteMethod(FuMethod method)
		{
			WriteSignature(method, method.GetParametersCount());
			WriteBody(method);
			int i = 0;
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				if (param!.Value != null) {
					WriteOverloads(method, i);
					break;
				}
				i++;
			}
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			OpenStringWriter();
			WriteDoc(klass.Documentation);
			WritePublic(klass);
			switch (klass.CallType) {
			case FuCallType.Normal:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Static:
			case FuCallType.Sealed:
				Write("final ");
				break;
			default:
				throw new NotImplementedException();
			}
			OpenClass(klass, "", " extends ");
			if (klass.CallType == FuCallType.Static) {
				Write("private ");
				Write(klass.Name);
				WriteLine("()");
				OpenBlock();
				CloseBlock();
			}
			else if (NeedsConstructor(klass)) {
				if (klass.Constructor != null) {
					WriteDoc(klass.Constructor!.Documentation);
					WriteVisibility(klass.Constructor!.Visibility);
				}
				Write(klass.Name);
				WriteLine("()");
				OpenBlock();
				WriteConstructorBody(klass);
				CloseBlock();
			}
			else if (klass.Id == FuId.ExceptionClass) {
				WriteExceptionConstructor(klass, "() { }");
				WriteExceptionConstructor(klass, "(String message) { super(message); }");
				WriteExceptionConstructor(klass, "(String message, Throwable cause) { super(message, cause); }");
				WriteExceptionConstructor(klass, "(Throwable cause) { super(cause); }");
			}
			WriteMembers(klass, true);
			CloseBlock();
			CreateJavaFile(klass.Name);
			WriteTopLevelNatives(program);
			WriteIncludes("import ", ";");
			WriteNewLine();
			CloseStringWriter();
			CloseFile();
		}

		void WritePriorityQueue()
		{
			CreateJavaFile("FuPriorityQueueEntry");
			WriteLine("class FuPriorityQueueEntry<TElement, TPriority extends Comparable<TPriority>>");
			WriteLine("\timplements Comparable<FuPriorityQueueEntry<TElement, TPriority>>");
			OpenBlock();
			WriteLine("private final TElement element;");
			WriteLine("private final TPriority priority;");
			WriteNewLine();
			WriteLine("public FuPriorityQueueEntry(TElement element, TPriority priority)");
			OpenBlock();
			WriteLine("this.element = element;");
			WriteLine("this.priority = priority;");
			CloseBlock();
			WriteNewLine();
			WriteLine("public TElement get()");
			OpenBlock();
			WriteLine("return element;");
			CloseBlock();
			WriteNewLine();
			WriteLine("public int compareTo(FuPriorityQueueEntry<TElement, TPriority> o)");
			OpenBlock();
			WriteLine("return priority.compareTo(o.priority);");
			CloseBlock();
			CloseBlock();
			CloseFile();
		}

		void WriteJsonElement(FuProgram program)
		{
			foreach (FuClass klass in program.System.JsonClasses)
				WriteClass(klass, program);
		}

		void WriteResources()
		{
			CreateJavaFile("FuResource");
			WriteLine("import java.io.DataInputStream;");
			WriteLine("import java.io.InputStream;");
			WriteLine("import java.io.IOException;");
			WriteNewLine();
			WriteLine("class FuResource");
			OpenBlock();
			WriteLine("static byte[] getByteArray(String name, int length)");
			OpenBlock();
			WriteLine("InputStream is = FuResource.class.getResourceAsStream(name);");
			WriteLine("if (is == null)");
			WriteLine("\tthrow new RuntimeException(\"Missing resource: \" + name);");
			WriteLine("DataInputStream dis = new DataInputStream(is);");
			WriteLine("byte[] result = new byte[length];");
			Write("try ");
			OpenBlock();
			Write("try ");
			OpenBlock();
			WriteLine("dis.readFully(result);");
			CloseBlock();
			Write("finally ");
			OpenBlock();
			WriteLine("dis.close();");
			CloseBlock();
			CloseBlock();
			Write("catch (IOException e) ");
			OpenBlock();
			WriteLine("throw new RuntimeException();");
			CloseBlock();
			WriteLine("return result;");
			CloseBlock();
			CloseBlock();
			CloseFile();
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.OutputFile = outputFile;
			this.Namespace = namespace_;
			this.HasPriorityQueue = false;
			this.HasJsonElement = false;
			WriteTypes(program);
			if (this.HasPriorityQueue)
				WritePriorityQueue();
			if (this.HasJsonElement)
				WriteJsonElement(program);
			if (program.Resources.Count > 0)
				WriteResources();
		}
	}

	public class GenJsNoModule : GenBase
	{

		bool StringWriter = false;

		bool ConsoleReadLine = false;

		protected override string GetTargetName() => "JavaScript";

		void WriteCamelCaseNotKeyword(string name)
		{
			WriteCamelCase(name);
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
				WriteChar('_');
				break;
			default:
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType:
				Write(symbol.Name);
				break;
			case FuConst konst:
				if (konst.Visibility == FuVisibility.Private)
					WriteChar('#');
				WriteUppercaseConstName(konst);
				break;
			case FuVar:
				WriteCamelCaseNotKeyword(symbol.Name);
				break;
			case FuMember member:
				if (member.Visibility == FuVisibility.Private) {
					WriteChar('#');
					WriteCamelCase(symbol.Name);
					if (symbol.Name == "Constructor")
						WriteChar('_');
				}
				else
					WriteCamelCaseNotKeyword(symbol.Name);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteName(value);
		}

		protected void WriteArrayElementType(FuType type)
		{
			switch (type.Id) {
			case FuId.SByteRange:
				Write("Int8");
				break;
			case FuId.ByteRange:
				Write("Uint8");
				break;
			case FuId.ShortRange:
				Write("Int16");
				break;
			case FuId.UShortRange:
				Write("Uint16");
				break;
			case FuId.IntType:
			case FuId.NIntType:
				Write("Int32");
				break;
			case FuId.LongType:
				Write("BigInt64");
				break;
			case FuId.FloatType:
				Write("Float32");
				break;
			case FuId.DoubleType:
				Write("Float64");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		internal override void VisitAggregateInitializer(FuAggregateInitializer expr)
		{
			FuArrayStorageType array = (FuArrayStorageType) expr.Type!;
			bool numeric = false;
			if (array.GetElementType() is FuNumericType number) {
				Write("new ");
				WriteArrayElementType(number);
				Write("Array(");
				numeric = true;
			}
			Write("[ ");
			WriteCoercedLiterals(null, expr.Items);
			Write(" ]");
			if (numeric)
				WriteChar(')');
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			switch (klass.Class.Id) {
			case FuId.ListClass:
			case FuId.QueueClass:
			case FuId.StackClass:
				Write("[]");
				break;
			case FuId.HashSetClass:
			case FuId.SortedSetClass:
				Write("new Set()");
				break;
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
				Write("{}");
				break;
			case FuId.OrderedDictionaryClass:
				Write("new Map()");
				break;
			case FuId.LockClass:
				NotSupported(klass, "Lock");
				break;
			default:
				Write("new ");
				if (klass.Class.Id == FuId.StringWriterClass)
					this.StringWriter = true;
				Write(klass.Class.Name);
				Write("()");
				break;
			}
		}

		protected override void WriteNewWithFields(FuReadWriteClassType type, FuAggregateInitializer init)
		{
			Write("Object.assign(");
			WriteNew(type, FuPriority.Argument);
			WriteChar(',');
			WriteObjectLiteral(init, ": ");
			WriteChar(')');
		}

		protected override void WriteVar(FuNamedValue def)
		{
			Write(def.Type!.IsFinal() && !def.IsAssignableStorage() ? "const " : "let ");
			base.WriteVar(def);
		}

		void WriteInterpolatedLiteral(string s)
		{
			int i = 0;
			foreach (int c in s) {
				i++;
				if (c == '`' || (c == '$' && i < s.Length && s[i] == '{'))
					WriteChar('\\');
				WriteChar(c);
			}
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			if (expr.IsToString('u')) {
				WriteCall("String.fromCodePoint", expr.Parts[0].Argument);
				return;
			}
			WriteChar('`');
			foreach (FuInterpolatedPart part in expr.Parts) {
				WriteInterpolatedLiteral(part.Prefix);
				Write("${");
				if (part.Width != 0 || part.Format != ' ') {
					if (part.Format == 'U' || part.Format == 'u')
						WriteCall("String.fromCodePoint", part.Argument);
					else {
						if (part.Argument is FuLiteralLong || part.Argument is FuPrefixExpr) {
							WriteChar('(');
							part.Argument.Accept(this, FuPriority.Primary);
							WriteChar(')');
						}
						else
							part.Argument.Accept(this, FuPriority.Primary);
						if (part.Argument.Type is FuNumericType) {
							switch (part.Format) {
							case 'E':
								Write(".toExponential(");
								if (part.Precision >= 0)
									VisitLiteralLong(part.Precision, FuPriority.Argument);
								Write(").toUpperCase()");
								break;
							case 'e':
								Write(".toExponential(");
								if (part.Precision >= 0)
									VisitLiteralLong(part.Precision, FuPriority.Argument);
								WriteChar(')');
								break;
							case 'F':
							case 'f':
								Write(".toFixed(");
								if (part.Precision >= 0)
									VisitLiteralLong(part.Precision, FuPriority.Argument);
								WriteChar(')');
								break;
							case 'X':
								Write(".toString(16).toUpperCase()");
								break;
							case 'x':
								Write(".toString(16)");
								break;
							default:
								Write(".toString()");
								break;
							}
							if (part.Precision >= 0) {
								switch (part.Format) {
								case 'D':
								case 'd':
								case 'X':
								case 'x':
									Write(".padStart(");
									VisitLiteralLong(part.Precision, FuPriority.Argument);
									Write(", \"0\")");
									break;
								default:
									break;
								}
							}
						}
					}
					if (part.Width > 0) {
						Write(".padStart(");
						VisitLiteralLong(part.Width, FuPriority.Argument);
						WriteChar(')');
					}
					else if (part.Width < 0) {
						Write(".padEnd(");
						VisitLiteralLong(-part.Width, FuPriority.Argument);
						WriteChar(')');
					}
				}
				else
					part.Argument.Accept(this, FuPriority.Argument);
				WriteChar('}');
			}
			WriteInterpolatedLiteral(expr.Suffix);
			WriteChar('`');
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol is FuMember member) {
				if (!member.IsStatic())
					Write("this");
				else if (this.CurrentMethod != null)
					Write(this.CurrentMethod!.Parent!.Name);
				else if (symbol is FuConst konst) {
					if (konst.Value is FuImplicitEnumValue)
						WriteUppercaseWithUnderscores(konst.Name);
					else
						konst.Value!.Accept(this, parent);
					return;
				}
				else
					throw new NotImplementedException();
				WriteChar('.');
			}
			WriteName(symbol);
			if (symbol.Parent is FuForeach forEach && forEach.Collection.Type is FuStringType) {
				Write(".codePointAt(0)");
				WriteNonNullOp();
			}
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			if (type is FuNumericType) {
				if (type.Id == FuId.LongType) {
					if (expr is FuLiteralLong) {
						expr.Accept(this, FuPriority.Primary);
						WriteChar('n');
						return;
					}
					if (expr.Type!.Id != FuId.LongType) {
						WriteCall("BigInt", expr);
						return;
					}
				}
				else if (expr.Type!.Id == FuId.LongType) {
					WriteCall("Number", expr);
					return;
				}
			}
			expr.Accept(this, parent);
		}

		protected override void WriteNotPromoted(FuType type, FuExpr expr)
		{
			WriteCoercedInternal(type, expr, FuPriority.Argument);
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			if (elementType is FuStorageType) {
				Write("Array.from({ length: ");
				lengthExpr.Accept(this, FuPriority.Argument);
				Write(" }, () => ");
				WriteNewStorage(elementType);
				WriteChar(')');
			}
			else {
				Write("new ");
				if (elementType is FuNumericType)
					WriteArrayElementType(elementType);
				WriteCall("Array", lengthExpr);
			}
		}

		protected override bool HasInitCode(FuNamedValue def) => false;

		protected override void WriteInitCode(FuNamedValue def)
		{
		}

		protected override void WriteResource(string name, int length)
		{
			Write("Fu.");
			WriteResourceName(name);
		}

		void WriteProperty(FuExpr expr, string s)
		{
			expr.Accept(this, FuPriority.Primary);
			WriteMemberOp(expr, null);
			Write(s);
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Write("process.stderr");
				break;
			case FuId.ConsoleOut:
				Write("process.stdout");
				break;
			case FuId.ListCount:
			case FuId.QueueCount:
			case FuId.StackCount:
				WriteProperty(expr.Left!, "length");
				break;
			case FuId.HashSetCount:
			case FuId.SortedSetCount:
			case FuId.OrderedDictionaryCount:
				WriteProperty(expr.Left!, "size");
				break;
			case FuId.DictionaryCount:
			case FuId.SortedDictionaryCount:
				WriteCall("Object.keys", expr.Left!);
				Write(".length");
				break;
			case FuId.MatchStart:
				WriteProperty(expr.Left!, "index");
				break;
			case FuId.MatchEnd:
				if (parent > FuPriority.Add)
					WriteChar('(');
				WritePostfix(expr.Left!, ".index + ");
				WritePostfix(expr.Left!, "[0].length");
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.MatchLength:
				WritePostfix(expr.Left!, "[0].length");
				break;
			case FuId.MatchValue:
				WritePostfix(expr.Left!, "[0]");
				break;
			case FuId.MathNaN:
				Write("NaN");
				break;
			case FuId.MathNegativeInfinity:
				Write("-Infinity");
				break;
			case FuId.MathPositiveInfinity:
				Write("Infinity");
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WriteProperty(expr, "length");
		}

		protected override void WriteCharAt(FuBinaryExpr expr)
		{
			WriteMethodCall(expr.Left, "charCodeAt", expr.Right!);
		}

		protected override void WriteBinaryOperand(FuExpr expr, FuPriority parent, FuBinaryExpr binary)
		{
			WriteCoerced(binary.IsRel() ? expr.Type! : binary.Type!, expr, parent);
		}

		void WriteSlice(FuExpr array, FuExpr offset, FuExpr length, FuPriority parent, string method)
		{
			if (IsWholeArray(array, offset, length))
				array.Accept(this, parent);
			else {
				WriteProperty(array, method);
				WriteChar('(');
				WriteStartEnd(offset, length);
				WriteChar(')');
			}
		}

		protected virtual void WriteNonNullOp()
		{
		}

		protected virtual void WriteDictionaryClearCast(FuExpr obj)
		{
		}

		void EndWrite(FuExpr arg)
		{
			if (arg.Type is FuStringType)
				arg.Accept(this, FuPriority.Argument);
			else
				WriteCall("String", arg);
			WriteChar(')');
		}

		void WriteWriteLine(string method, List<FuExpr> args)
		{
			Write(method);
			WriteChar('(');
			if (args.Count == 0)
				Write("\"\"");
			else if (args[0].Type!.Id == FuId.LongType)
				WriteCall("String", args[0]);
			else
				args[0].Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		static bool IsIdentifier(string s)
		{
			if (s.Length == 0 || s[0] < 'A')
				return false;
			foreach (int c in s) {
				if (!FuLexer.IsLetterOrDigit(c))
					return false;
			}
			return true;
		}

		void WriteNewRegex(List<FuExpr> args, int argIndex)
		{
			FuExpr pattern = args[argIndex];
			if (pattern is FuLiteralString literal) {
				WriteRegexLiteral(literal.Value);
				WriteRegexOptions(args, "", "", "", "i", "m", "s");
			}
			else {
				Write("new RegExp(");
				pattern.Accept(this, FuPriority.Argument);
				WriteRegexOptions(args, ", \"", "", "\"", "i", "m", "s");
				WriteChar(')');
			}
		}

		void WriteTypeofEquals(FuExpr obj, string name, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			Write("typeof(");
			obj.Accept(this, FuPriority.Argument);
			Write(") == \"");
			Write(name);
			WriteChar('"');
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		static bool HasLong(List<FuExpr> args) => args.Exists(arg => arg.Type!.Id == FuId.LongType);

		void WriteMathMaxMin(FuMethod method, string name, int op, List<FuExpr> args)
		{
			if (HasLong(args)) {
				Write("((x, y) => x ");
				WriteChar(op);
				Write(" y ? x : y)");
				WriteInParentheses(args);
			}
			else
				WriteCall(name, args[0], args[1]);
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.StringEndsWith:
			case FuId.StringIndexOf:
			case FuId.StringLastIndexOf:
			case FuId.StringStartsWith:
			case FuId.ArraySortAll:
			case FuId.ListIndexOf:
			case FuId.StackPush:
			case FuId.StackPop:
			case FuId.HashSetAdd:
			case FuId.HashSetClear:
			case FuId.SortedSetAdd:
			case FuId.SortedSetClear:
			case FuId.OrderedDictionaryClear:
			case FuId.StringWriterClear:
			case FuId.StringWriterToString:
			case FuId.MathMethod:
			case FuId.MathLog2:
			case FuId.MathRound:
			case FuId.MathSqrt:
				if (obj == null)
					WriteLocalName(method, FuPriority.Primary);
				else {
					if (IsReferenceTo(obj!, FuId.BasePtr))
						Write("super.");
					else {
						obj!.Accept(this, FuPriority.Primary);
						WriteMemberOp(obj!, null);
					}
					WriteName(method);
				}
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				args[0].Accept(this, parent);
				break;
			case FuId.EnumHasFlag:
				WriteEnumHasFlag(obj!, args, parent);
				break;
			case FuId.EnumToInt:
				obj!.Accept(this, parent);
				break;
			case FuId.IntTryParse:
			case FuId.NIntTryParse:
				Write("(() => { const fuparsed = parseInt(");
				args[0].Accept(this, FuPriority.Argument);
				WriteTryParseRadix(args);
				Write("); ");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = isNaN(fuparsed) ? 0 : fuparsed; return !isNaN(fuparsed); })()");
				break;
			case FuId.LongTryParse:
				if (args.Count != 1)
					NotSupported(args[1], "Radix");
				Write("(() => { try { ");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = BigInt(");
				args[0].Accept(this, FuPriority.Argument);
				Write("); return true; } catch { ");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = 0n; return false; }})()");
				break;
			case FuId.FloatTryParse:
			case FuId.DoubleTryParse:
				Write("(() => { const fuparsed = parseFloat(");
				args[0].Accept(this, FuPriority.Argument);
				Write("); ");
				obj!.Accept(this, FuPriority.Assign);
				Write(" = isNaN(fuparsed) ? 0 : fuparsed; return !isNaN(fuparsed); })()");
				break;
			case FuId.StringContains:
			case FuId.ArrayContains:
			case FuId.ListContains:
				WriteMethodCall(obj!, "includes", args[0]);
				break;
			case FuId.StringReplace:
				WriteMethodCall(obj!, "replaceAll", args[0], args[1]);
				break;
			case FuId.StringSubstring:
				WriteProperty(obj!, "substring(");
				args[0].Accept(this, FuPriority.Argument);
				if (args.Count == 2) {
					Write(", ");
					WriteAdd(args[0], args[1]);
				}
				WriteChar(')');
				break;
			case FuId.StringToLower:
				WriteProperty(obj!, "toLowerCase()");
				break;
			case FuId.StringToUpper:
				WriteProperty(obj!, "toUpperCase()");
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				WriteProperty(obj!, "fill(");
				args[0].Accept(this, FuPriority.Argument);
				if (args.Count == 3) {
					Write(", ");
					WriteStartEnd(args[1], args[2]);
				}
				WriteChar(')');
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				args[1].Accept(this, FuPriority.Primary);
				WriteMemberOp(args[1], null);
				if (obj!.Type!.AsClassType().GetElementType() is FuNumericType) {
					Write("set(");
					WriteSlice(obj!, args[0], args[3], FuPriority.Argument, method.Id == FuId.ArrayCopyTo ? "subarray" : "slice");
					if (!args[2].IsLiteralZero()) {
						Write(", ");
						args[2].Accept(this, FuPriority.Argument);
					}
				}
				else {
					Write("splice(");
					args[2].Accept(this, FuPriority.Argument);
					Write(", ");
					args[3].Accept(this, FuPriority.Argument);
					Write(", ...");
					WriteSlice(obj!, args[0], args[3], FuPriority.Primary, "slice");
				}
				WriteChar(')');
				break;
			case FuId.ArraySortPart:
				WriteProperty(obj!, "subarray(");
				WriteStartEnd(args[0], args[1]);
				Write(").sort()");
				break;
			case FuId.ListAdd:
				WriteListAdd(obj!, "push", args);
				break;
			case FuId.ListAddRange:
				WriteProperty(obj!, "push(...");
				args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ListAll:
				WriteMethodCall(obj!, "every", args[0]);
				break;
			case FuId.ListAny:
				WriteMethodCall(obj!, "some", args[0]);
				break;
			case FuId.ListClear:
			case FuId.QueueClear:
			case FuId.StackClear:
				WriteProperty(obj!, "length = 0");
				break;
			case FuId.ListInsert:
				WriteListInsert(obj!, "splice", args, ", 0, ");
				break;
			case FuId.ListLast:
			case FuId.StackPeek:
				WriteProperty(obj!, "at(-1)");
				WriteNonNullOp();
				break;
			case FuId.ListRemoveAt:
				WriteProperty(obj!, "splice(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", 1)");
				break;
			case FuId.ListRemoveRange:
				WriteMethodCall(obj!, "splice", args[0], args[1]);
				break;
			case FuId.ListSortAll:
				WriteProperty(obj!, "sort((a, b) => a - b)");
				break;
			case FuId.ListSortPart:
				WriteProperty(obj!, "splice(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ...");
				WriteSlice(obj!, args[0], args[1], FuPriority.Primary, "slice");
				Write(".sort((a, b) => a - b))");
				break;
			case FuId.QueueDequeue:
				WriteProperty(obj!, "shift()");
				break;
			case FuId.QueueEnqueue:
				WriteMethodCall(obj!, "push", args[0]);
				break;
			case FuId.QueuePeek:
				WritePostfix(obj!, "[0]");
				break;
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
			case FuId.OrderedDictionaryContainsKey:
				WriteMethodCall(obj!, "has", args[0]);
				break;
			case FuId.HashSetRemove:
			case FuId.SortedSetRemove:
			case FuId.OrderedDictionaryRemove:
				WriteMethodCall(obj!, "delete", args[0]);
				break;
			case FuId.DictionaryAdd:
				WriteDictionaryAdd(obj!, args);
				break;
			case FuId.DictionaryClear:
			case FuId.SortedDictionaryClear:
				Write("for (const key in ");
				obj!.Accept(this, FuPriority.Argument);
				WriteCharLine(')');
				Write("\tdelete ");
				WritePostfix(obj!, "[key");
				WriteDictionaryClearCast(obj!);
				WriteChar(']');
				break;
			case FuId.DictionaryContainsKey:
			case FuId.SortedDictionaryContainsKey:
				WriteMethodCall(obj!, "hasOwnProperty", args[0]);
				break;
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryRemove:
				Write("delete ");
				WriteIndexing(obj!, args[0]);
				break;
			case FuId.TextWriterFlush:
				break;
			case FuId.TextWriterWrite:
				WriteProperty(obj!, "write(");
				EndWrite(args[0]);
				break;
			case FuId.TextWriterWriteChar:
				WriteMethodCall(obj!, "write(String.fromCharCode", args[0]);
				WriteChar(')');
				break;
			case FuId.TextWriterWriteCodePoint:
				WriteMethodCall(obj!, "write(String.fromCodePoint", args[0]);
				WriteChar(')');
				break;
			case FuId.TextWriterWriteLine:
				if (IsReferenceTo(obj!, FuId.ConsoleError))
					WriteWriteLine("console.error", args);
				else if (IsReferenceTo(obj!, FuId.ConsoleOut))
					WriteWriteLine("console.log", args);
				else {
					WriteProperty(obj!, "write(");
					if (args.Count != 0) {
						args[0].Accept(this, FuPriority.Add);
						Write(" + ");
					}
					Write("\"\\n\")");
				}
				break;
			case FuId.ConsoleReadLine:
				this.ConsoleReadLine = true;
				Write("readLineSync()");
				break;
			case FuId.ConsoleWrite:
				Write("process.stdout.write(");
				EndWrite(args[0]);
				break;
			case FuId.ConsoleWriteLine:
				WriteWriteLine("console.log", args);
				break;
			case FuId.BitConverterInt32BitsToSingle:
			case FuId.BitConverterInt64BitsToDouble:
			case FuId.BitConverterSingleToInt32Bits:
			case FuId.BitConverterDoubleToInt64Bits:
				Write("new ");
				WriteArrayElementType(type);
				Write("Array(new ");
				WriteArrayElementType(method.FirstParameter()!.Type!);
				Write("Array([ ");
				args[0].Accept(this, FuPriority.Argument);
				Write(" ]).buffer)[0]");
				break;
			case FuId.ConvertToBase64String:
				Write("btoa(String.fromCodePoint(...");
				WriteSlice(args[0], args[1], args[2], FuPriority.Primary, "subarray");
				Write("))");
				break;
			case FuId.UTF8GetByteCount:
				Write("new TextEncoder().encode(");
				args[0].Accept(this, FuPriority.Argument);
				Write(").length");
				break;
			case FuId.UTF8GetBytesAlloc:
				WriteCall("new TextEncoder().encode", args[0]);
				break;
			case FuId.UTF8GetBytesCopy:
				Write("new TextEncoder().encodeInto(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				if (args[2].IsLiteralZero())
					args[1].Accept(this, FuPriority.Argument);
				else
					WriteMethodCall(args[1], "subarray", args[2]);
				WriteChar(')');
				break;
			case FuId.UTF8GetString:
				Write("new TextDecoder().decode(");
				WriteSlice(args[0], args[1], args[2], FuPriority.Argument, "subarray");
				WriteChar(')');
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				if (parent > FuPriority.CondOr)
					WriteChar('(');
				if (args[0] is FuLiteralString literal && IsIdentifier(literal.Value)) {
					Write("process.env.");
					Write(literal.Value);
				}
				else {
					Write("process.env[");
					args[0].Accept(this, FuPriority.Argument);
					WriteChar(']');
				}
				Write(" ?? null");
				if (parent > FuPriority.CondOr)
					WriteChar(')');
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Write("BigInt(Date.now())");
				break;
			case FuId.RegexCompile:
				WriteNewRegex(args, 0);
				break;
			case FuId.RegexEscape:
				WriteCall("RegExp.escape", args[0]);
				break;
			case FuId.RegexIsMatchStr:
				WriteNewRegex(args, 1);
				WriteCall(".test", args[0]);
				break;
			case FuId.RegexIsMatchRegex:
				WriteMethodCall(obj!, "test", args[0]);
				break;
			case FuId.MatchFindStr:
			case FuId.MatchFindRegex:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteChar('(');
				obj!.Accept(this, FuPriority.Assign);
				Write(" = ");
				if (method.Id == FuId.MatchFindStr)
					WriteNewRegex(args, 1);
				else
					args[1].Accept(this, FuPriority.Primary);
				WriteCall(".exec", args[0]);
				WriteNonNullOp();
				Write(") != null");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.MatchGetCapture:
				WriteIndexing(obj!, args[0]);
				break;
			case FuId.JsonElementParse:
				WriteCall("JSON.parse", args[0]);
				break;
			case FuId.JsonElementIsObject:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WritePostfix(obj!, "?.constructor == Object");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.JsonElementIsArray:
				WriteCall("Array.isArray", obj!);
				break;
			case FuId.JsonElementIsString:
				WriteTypeofEquals(obj!, "string", parent);
				break;
			case FuId.JsonElementIsNumber:
				WriteTypeofEquals(obj!, "number", parent);
				break;
			case FuId.JsonElementIsBoolean:
				WriteTypeofEquals(obj!, "boolean", parent);
				break;
			case FuId.JsonElementIsNull:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				obj!.Accept(this, FuPriority.Equality);
				Write(" === null");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				obj!.Accept(this, parent);
				break;
			case FuId.MathAbs:
				WriteCall(args[0].Type!.Id == FuId.LongType ? "(x => x < 0n ? -x : x)" : "Math.abs", args[0]);
				break;
			case FuId.MathCeiling:
				WriteCall("Math.ceil", args[0]);
				break;
			case FuId.MathClamp:
				if (HasLong(args)) {
					Write("((x, min, max) => x < min ? min : x > max ? max : x)");
					WriteInParentheses(args);
				}
				else {
					Write("Math.min(Math.max(");
					WriteClampAsMinMax(args);
				}
				break;
			case FuId.MathFusedMultiplyAdd:
				if (parent > FuPriority.Add)
					WriteChar('(');
				args[0].Accept(this, FuPriority.Mul);
				Write(" * ");
				args[1].Accept(this, FuPriority.Mul);
				Write(" + ");
				args[2].Accept(this, FuPriority.Add);
				if (parent > FuPriority.Add)
					WriteChar(')');
				break;
			case FuId.MathIsFinite:
			case FuId.MathIsNaN:
				WriteCamelCase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathIsInfinity:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteCall("Math.abs", args[0]);
				Write(" == Infinity");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.MathMax:
				WriteMathMaxMin(method, "Math.max", '>', args);
				break;
			case FuId.MathMin:
				WriteMathMaxMin(method, "Math.min", '<', args);
				break;
			case FuId.MathTruncate:
				WriteCall("Math.trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteAssign(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left is FuBinaryExpr indexing && indexing.Op == FuToken.LeftBracket && indexing.Left.Type is FuClassType dict && dict.Class.Id == FuId.OrderedDictionaryClass)
				WriteMethodCall(indexing.Left, "set", indexing.Right!, expr.Right);
			else
				base.WriteAssign(expr, parent);
		}

		protected override void WriteOpAssignRight(FuBinaryExpr expr)
		{
			WriteCoerced(expr.Left.Type!, expr.Right!, FuPriority.Argument);
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left.Type is FuClassType dict && dict.Class.Id == FuId.OrderedDictionaryClass)
				WriteMethodCall(expr.Left, "get", expr.Right!);
			else
				base.WriteIndexingExpr(expr, parent);
		}

		protected override string GetIsOperator() => " instanceof ";

		protected virtual void WriteBoolAndOr(FuBinaryExpr expr)
		{
			Write("!!");
			base.VisitBinaryExpr(expr, FuPriority.Primary);
		}

		void WriteBoolAndOrAssign(FuBinaryExpr expr, FuPriority parent)
		{
			expr.Right!.Accept(this, parent);
			WriteCharLine(')');
			WriteChar('\t');
			expr.Left.Accept(this, FuPriority.Assign);
		}

		void WriteIsVar(bool switchVar, FuExpr expr, string? name, FuSymbol klass, FuPriority parent)
		{
			if (parent > FuPriority.Rel)
				WriteChar('(');
			if (name != null) {
				WriteChar('(');
				WriteCamelCaseNotKeyword(name!);
				Write(" = ");
				WriteExprOrSwitchValue(switchVar, expr, FuPriority.Argument);
				WriteChar(')');
			}
			else
				WriteExprOrSwitchValue(switchVar, expr, FuPriority.Rel);
			Write(" instanceof ");
			Write(klass.Name);
			if (parent > FuPriority.Rel)
				WriteChar(')');
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Slash when expr.Type is FuIntegerType && expr.Type!.Id != FuId.LongType:
				if (parent > FuPriority.Or)
					WriteChar('(');
				expr.Left.Accept(this, FuPriority.Mul);
				Write(" / ");
				expr.Right!.Accept(this, FuPriority.Primary);
				Write(" | 0");
				if (parent > FuPriority.Or)
					WriteChar(')');
				break;
			case FuToken.And when expr.Type!.Id == FuId.BoolType:
			case FuToken.Or when expr.Type!.Id == FuId.BoolType:
				WriteBoolAndOr(expr);
				break;
			case FuToken.Xor when expr.Type!.Id == FuId.BoolType:
				WriteEqual(expr.Left, expr.Right!, parent, true);
				break;
			case FuToken.DivAssign when expr.Type is FuIntegerType && expr.Type!.Id != FuId.LongType:
				if (parent > FuPriority.Assign)
					WriteChar('(');
				expr.Left.Accept(this, FuPriority.Assign);
				Write(" = ");
				expr.Left.Accept(this, FuPriority.Mul);
				Write(" / ");
				expr.Right!.Accept(this, FuPriority.Primary);
				Write(" | 0");
				if (parent > FuPriority.Assign)
					WriteChar(')');
				break;
			case FuToken.AndAssign when expr.Type!.Id == FuId.BoolType:
				Write("if (!");
				WriteBoolAndOrAssign(expr, FuPriority.Primary);
				Write(" = false");
				break;
			case FuToken.OrAssign when expr.Type!.Id == FuId.BoolType:
				Write("if (");
				WriteBoolAndOrAssign(expr, FuPriority.Argument);
				Write(" = true");
				break;
			case FuToken.XorAssign when expr.Type!.Id == FuId.BoolType:
				expr.Left.Accept(this, FuPriority.Assign);
				Write(" = ");
				WriteEqual(expr.Left, expr.Right!, FuPriority.Argument, true);
				break;
			case FuToken.Is when expr.Right is FuVar def:
				WriteIsVar(false, expr.Left, def.Name, def.Type!, parent);
				break;
			default:
				base.VisitBinaryExpr(expr, parent);
				break;
			}
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			WriteName(expr.First!);
			Write(" => ");
			if (HasTemporaries(expr.Body)) {
				OpenBlock();
				WriteTemporaries(expr.Body);
				Write("return ");
				expr.Body.Accept(this, FuPriority.Argument);
				WriteCharLine(';');
				CloseBlock();
			}
			else
				expr.Body.Accept(this, FuPriority.Statement);
		}

		protected override void StartTemporaryVar(FuType type)
		{
			throw new NotImplementedException();
		}

		protected override void DefineObjectLiteralTemporary(FuUnaryExpr expr)
		{
		}

		protected virtual void WriteAsType(FuExpr expr, FuVar def)
		{
			expr.Accept(this, FuPriority.Argument);
		}

		void WriteVarCast(FuVar def, FuExpr value)
		{
			Write(def.IsAssigned ? "let " : "const ");
			WriteCamelCaseNotKeyword(def.Name);
			Write(" = ");
			WriteAsType(value, def);
			WriteCharLine(';');
		}

		protected override void WriteAssertCast(FuBinaryExpr expr)
		{
			FuVar def = (FuVar) expr.Right!;
			WriteVarCast(def, expr.Left);
		}

		protected override void WriteAssert(FuAssert statement)
		{
			if (statement.CompletesNormally()) {
				WriteTemporaries(statement.Cond);
				Write("console.assert(");
				statement.Cond.Accept(this, FuPriority.Argument);
				if (statement.Message != null) {
					Write(", ");
					statement.Message!.Accept(this, FuPriority.Argument);
				}
			}
			else {
				Write("throw new Error(");
				if (statement.Message != null)
					statement.Message!.Accept(this, FuPriority.Argument);
			}
			WriteLine(");");
		}

		protected override void StartBreakGoto()
		{
			Write("break fuswitch");
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("for (const ");
			FuClassType klass = (FuClassType) statement.Collection.Type!;
			switch (klass.Class.Id) {
			case FuId.StringClass:
			case FuId.ArrayStorageClass:
			case FuId.ListClass:
			case FuId.HashSetClass:
				WriteName(statement.GetVar());
				Write(" of ");
				statement.Collection.Accept(this, FuPriority.Argument);
				break;
			case FuId.SortedSetClass:
				WriteName(statement.GetVar());
				Write(" of ");
				switch (klass.GetElementType()) {
				case FuNumericType number:
					Write("new ");
					WriteArrayElementType(number);
					Write("Array(");
					break;
				case FuEnum:
					Write("new Int32Array(");
					break;
				default:
					Write("Array.from(");
					break;
				}
				statement.Collection.Accept(this, FuPriority.Argument);
				Write(").sort()");
				break;
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
			case FuId.OrderedDictionaryClass:
				WriteChar('[');
				WriteName(statement.GetVar());
				Write(", ");
				WriteName(statement.GetValueVar());
				Write("] of ");
				if (klass.Class.Id == FuId.OrderedDictionaryClass)
					statement.Collection.Accept(this, FuPriority.Argument);
				else {
					WriteCall("Object.entries", statement.Collection);
					switch (statement.GetVar().Type) {
					case FuStringType:
						if (klass.Class.Id == FuId.SortedDictionaryClass)
							Write(".sort((a, b) => a[0].localeCompare(b[0]))");
						break;
					case FuNumericType:
					case FuEnum:
						Write(".map(e => [+e[0], e[1]])");
						if (klass.Class.Id == FuId.SortedDictionaryClass)
							Write(".sort((a, b) => a[0] - b[0])");
						break;
					default:
						throw new NotImplementedException();
					}
				}
				break;
			default:
				throw new NotImplementedException();
			}
			WriteChar(')');
			WriteChild(statement.Body);
		}

		internal override void VisitLock(FuLock statement)
		{
			NotSupported(statement, "'lock'");
		}

		protected override void WriteSwitchVar(FuExpr expr)
		{
			Write("const fuSwitchValue = ");
			expr.Accept(this, FuPriority.Argument);
		}

		protected override void WriteSwitchCaseCond(bool switchVar, FuExpr switchValue, FuExpr value, FuPriority parent)
		{
			switch (value) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass:
				WriteIsVar(switchVar, switchValue, null, symbol.Symbol!, parent);
				break;
			case FuVar def:
				WriteIsVar(switchVar, switchValue, parent == FuPriority.CondAnd ? def.Name : null, def.Type!, parent);
				break;
			default:
				base.WriteSwitchCaseCond(switchVar, switchValue, value, parent);
				break;
			}
		}

		protected override void WriteIfCaseBody(List<FuStatement> body, bool doWhile, FuSwitch statement, FuCase? kase)
		{
			if (kase != null && kase!.Values[0] is FuVar caseVar) {
				WriteChar(' ');
				OpenBlock();
				WriteVarCast(caseVar, statement.Value);
				WriteFirstStatements(kase!.Body, FuSwitch.LengthWithoutTrailingBreak(kase!.Body));
				CloseBlock();
			}
			else
				base.WriteIfCaseBody(body, doWhile, statement, kase);
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			if (statement.IsTypeMatching() || statement.HasWhen()) {
				if (statement.Cases.Exists(kase => FuSwitch.HasEarlyBreak(kase.Body)) || FuSwitch.HasEarlyBreak(statement.DefaultBody)) {
					WriteSwitchLabel(statement);
					OpenBlock();
					WriteSwitchAsIfs(statement, false);
					CloseBlock();
				}
				else
					WriteSwitchAsIfs(statement, false);
			}
			else
				base.VisitSwitch(statement);
		}

		protected override void WriteException()
		{
			Write("Error");
		}

		protected virtual void StartContainerType(FuContainerType container)
		{
			WriteNewLine();
			WriteDoc(container.Documentation);
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			if (previous != null)
				WriteCharLine(',');
			WriteDoc(konst.Documentation);
			WriteUppercaseWithUnderscores(konst.Name);
			Write(" : ");
			VisitLiteralLong(konst.Value!.IntValue(), FuPriority.Argument);
		}

		protected override void WriteEnum(FuEnum enu)
		{
			StartContainerType(enu);
			Write("const ");
			Write(enu.Name);
			Write(" = ");
			OpenBlock();
			enu.AcceptValues(this);
			WriteNewLine();
			CloseBlock();
		}

		protected override void WriteConst(FuConst konst)
		{
			if (konst.Visibility != FuVisibility.Private || konst.Type is FuArrayStorageType) {
				WriteNewLine();
				WriteDoc(konst.Documentation);
				Write("static ");
				WriteName(konst);
				Write(" = ");
				konst.Value!.Accept(this, FuPriority.Argument);
				WriteCharLine(';');
			}
		}

		protected override void WriteField(FuField field)
		{
			WriteDoc(field.Documentation);
			base.WriteVar(field);
			WriteCharLine(';');
		}

		protected override void WriteMethod(FuMethod method)
		{
			if (method.CallType == FuCallType.Abstract)
				return;
			WriteNewLine();
			WriteMethodDoc(method);
			if (method.CallType == FuCallType.Static)
				Write("static ");
			WriteName(method);
			WriteParameters(method, method.Id != FuId.Main);
			WriteBody(method);
		}

		protected void OpenJsClass(FuClass klass)
		{
			OpenClass(klass, "", " extends ");
			if (klass.Id == FuId.ExceptionClass) {
				Write("name = \"");
				Write(klass.Name);
				WriteLine("\";");
			}
		}

		protected void WriteConstructor(FuClass klass)
		{
			WriteLine("constructor()");
			OpenBlock();
			if (klass.Parent is FuClass)
				WriteLine("super();");
			WriteConstructorBody(klass);
			CloseBlock();
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			if (!WriteBaseClass(klass, program))
				return;
			StartContainerType(klass);
			OpenJsClass(klass);
			if (NeedsConstructor(klass)) {
				if (klass.Constructor != null)
					WriteDoc(klass.Constructor!.Documentation);
				WriteConstructor(klass);
			}
			WriteMembers(klass, true);
			CloseBlock();
		}

		void WriteMain(FuMethod main)
		{
			WriteNewLine();
			if (main.Type!.Id == FuId.IntType)
				Write("process.exit(");
			Write(main.Parent!.Name);
			Write(".main(");
			if (main.Parameters.Count() == 1)
				Write("process.argv.slice(2)");
			if (main.Type!.Id == FuId.IntType)
				WriteChar(')');
			WriteCharLine(')');
		}

		protected virtual void WriteNamedType(string name)
		{
		}

		protected void WriteLib(FuProgram program)
		{
			if (this.StringWriter) {
				WriteNewLine();
				WriteLine("class StringWriter");
				OpenBlock();
				WriteLine("#buf = \"\";");
				WriteNewLine();
				Write("write(s");
				WriteNamedType("string");
				WriteChar(')');
				WriteNamedType("void");
				WriteNewLine();
				OpenBlock();
				WriteLine("this.#buf += s;");
				CloseBlock();
				WriteNewLine();
				Write("clear()");
				WriteNamedType("void");
				WriteNewLine();
				OpenBlock();
				WriteLine("this.#buf = \"\";");
				CloseBlock();
				WriteNewLine();
				Write("toString()");
				WriteNamedType("string");
				WriteNewLine();
				OpenBlock();
				WriteLine("return this.#buf;");
				CloseBlock();
				CloseBlock();
			}
			if (this.ConsoleReadLine) {
				WriteNewLine();
				WriteLine("import fs from \"node:fs\";");
				WriteNewLine();
				Write("function readLineSync()");
				WriteNamedType("string");
				WriteNewLine();
				OpenBlock();
				WriteLine("const buf = Buffer.alloc(1);");
				WriteLine("const result = [];");
				WriteLine("while (fs.readSync(0, buf) == 1 && buf[0] != 10)");
				WriteLine("\tresult.push(buf[0]);");
				WriteLine("if (result.length > 0 && result.at(-1) == 13)");
				WriteLine("\tresult.pop();");
				WriteLine("return new TextDecoder().decode(new Uint8Array(result));");
				CloseBlock();
			}
			if (program.Resources.Count > 0) {
				WriteNewLine();
				WriteLine("class Fu");
				OpenBlock();
				foreach ((string name, List<byte> content) in program.Resources) {
					Write("static ");
					WriteResourceName(name);
					WriteLine(" = new Uint8Array([");
					WriteChar('\t');
					WriteBytes(content);
					WriteLine(" ]);");
				}
				WriteNewLine();
				CloseBlock();
			}
			if (program.Main != null)
				WriteMain(program.Main!);
		}

		protected virtual void WriteUseStrict()
		{
			WriteNewLine();
			WriteLine("\"use strict\";");
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			CreateFile(null, outputFile);
			WriteUseStrict();
			WriteTopLevelNatives(program);
			WriteTypes(program);
			WriteLib(program);
			CloseFile();
		}
	}

	public class GenJs : GenJsNoModule
	{

		protected override void StartContainerType(FuContainerType container)
		{
			base.StartContainerType(container);
			if (container.IsPublic)
				Write("export ");
		}

		protected override void WriteUseStrict()
		{
		}
	}

	public class GenTs : GenJs
	{

		FuSystem System = null!;

		bool GenFullCode = false;

		protected override string GetTargetName() => "TypeScript";

		public GenTs WithGenFullCode()
		{
			this.GenFullCode = true;
			return this;
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			WriteEnumValue(konst, this.GenFullCode);
			WriteCharLine(',');
		}

		protected override void WriteEnum(FuEnum enu)
		{
			StartContainerType(enu);
			Write("enum ");
			Write(enu.Name);
			WriteChar(' ');
			OpenBlock();
			enu.AcceptValues(this);
			CloseBlock();
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteName(value);
			Write(": ");
			WriteType(value.Type!);
		}

		void WriteType(FuType type, bool readOnly = false)
		{
			switch (type) {
			case FuNumericType:
				Write(type.Id == FuId.LongType ? "bigint" : "number");
				break;
			case FuEnum enu:
				Write(enu.Id == FuId.BoolType ? "boolean" : enu.Name);
				break;
			case FuClassType klass:
				readOnly |= !(klass is FuReadWriteClassType);
				switch (klass.Class.Id) {
				case FuId.StringClass:
					Write("string");
					break;
				case FuId.ArrayPtrClass when !(klass.GetElementType() is FuNumericType):
				case FuId.ArrayStorageClass when !(klass.GetElementType() is FuNumericType):
				case FuId.ListClass:
				case FuId.QueueClass:
				case FuId.StackClass:
					if (readOnly)
						Write("readonly ");
					if (klass.GetElementType().Nullable)
						WriteChar('(');
					WriteType(klass.GetElementType());
					if (klass.GetElementType().Nullable)
						WriteChar(')');
					Write("[]");
					break;
				default:
					if (readOnly && klass.Class.TypeParameterCount > 0)
						Write("Readonly<");
					switch (klass.Class.Id) {
					case FuId.ArrayPtrClass:
					case FuId.ArrayStorageClass:
						WriteArrayElementType(klass.GetElementType());
						Write("Array");
						break;
					case FuId.ExceptionClass:
						WriteExceptionClass(klass.Class);
						break;
					case FuId.HashSetClass:
					case FuId.SortedSetClass:
						Write("Set<");
						WriteType(klass.GetElementType(), false);
						WriteChar('>');
						break;
					case FuId.DictionaryClass:
					case FuId.SortedDictionaryClass:
						if (klass.GetKeyType() is FuEnum)
							Write("Partial<");
						Write("Record<");
						WriteType(klass.GetKeyType());
						Write(", ");
						WriteType(klass.GetValueType());
						WriteChar('>');
						if (klass.GetKeyType() is FuEnum)
							WriteChar('>');
						break;
					case FuId.OrderedDictionaryClass:
						Write("Map<");
						WriteType(klass.GetKeyType());
						Write(", ");
						WriteType(klass.GetValueType());
						WriteChar('>');
						break;
					case FuId.RegexClass:
						Write("RegExp");
						break;
					case FuId.MatchClass:
						Write("RegExpMatchArray");
						break;
					case FuId.JsonElementClass:
						Write("any");
						break;
					default:
						Write(klass.Class.Name);
						break;
					}
					if (readOnly && klass.Class.TypeParameterCount > 0)
						WriteChar('>');
					break;
				}
				if (type.Nullable)
					Write(" | null");
				break;
			default:
				Write(type.Name);
				break;
			}
		}

		protected override void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			if (left.Type != null && left.Type!.Nullable)
				WriteChar('!');
			WriteChar('.');
		}

		protected override void WriteIndexingInfix(FuExpr collection)
		{
			if (collection.Type!.Nullable)
				WriteChar('!');
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			if (expr.Left.Type is FuClassType dict && dict.Class.Id == FuId.OrderedDictionaryClass) {
				if (parent > FuPriority.Rel)
					WriteChar('(');
				WriteMethodCall(expr.Left, "get", expr.Right!);
				Write(" as ");
				WriteType(expr.Type!);
				if (parent > FuPriority.Rel)
					WriteChar(')');
			}
			else
				base.WriteIndexingExpr(expr, parent);
		}

		protected override void WriteBinaryOperand(FuExpr expr, FuPriority parent, FuBinaryExpr binary)
		{
			FuType type = binary.Type!;
			if (expr.Type is FuNumericType && binary.IsRel()) {
				type = this.System.PromoteNumericTypes(binary.Left.Type!, binary.Right!.Type!);
			}
			WriteCoerced(type, expr, parent);
		}

		protected override void WriteEqualOperand(FuExpr expr, FuExpr other)
		{
			if (expr.Type is FuNumericType)
				WriteCoerced(this.System.PromoteNumericTypes(expr.Type!, other.Type!), expr, FuPriority.Equality);
			else
				expr.Accept(this, FuPriority.Equality);
		}

		protected override void WriteBoolAndOr(FuBinaryExpr expr)
		{
			Write("[ ");
			expr.Left.Accept(this, FuPriority.Argument);
			Write(", ");
			expr.Right!.Accept(this, FuPriority.Argument);
			Write(" ].");
			Write(expr.Op == FuToken.And ? "every" : "some");
			Write("(Boolean)");
		}

		protected override void DefineIsVar(FuBinaryExpr binary)
		{
			if (binary.Right is FuVar def) {
				EnsureChildBlock();
				Write("let ");
				WriteName(def);
				Write(": ");
				WriteType(binary.Left.Type!);
				EndStatement();
			}
		}

		protected override void WriteNonNullOp()
		{
			WriteChar('!');
		}

		protected override void WriteAsType(FuExpr expr, FuVar def)
		{
			expr.Accept(this, FuPriority.Rel);
			Write(" as ");
			Write(def.Type!.Name);
		}

		protected override void WriteDictionaryClearCast(FuExpr obj)
		{
			if (obj.Type!.AsClassType().GetKeyType() is FuEnum enu) {
				Write(" as unknown as ");
				Write(enu.Name);
			}
		}

		void WriteVisibility(FuVisibility visibility)
		{
			switch (visibility) {
			case FuVisibility.Private:
			case FuVisibility.Internal:
				break;
			case FuVisibility.Protected:
				Write("protected ");
				break;
			case FuVisibility.Public:
				Write("public ");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteConst(FuConst konst)
		{
			WriteNewLine();
			WriteDoc(konst.Documentation);
			WriteVisibility(konst.Visibility);
			Write("static readonly ");
			WriteName(konst);
			Write(": ");
			WriteType(konst.Type!, true);
			if (this.GenFullCode) {
				Write(" = ");
				konst.Value!.Accept(this, FuPriority.Argument);
			}
			WriteCharLine(';');
		}

		protected override void WriteField(FuField field)
		{
			WriteDoc(field.Documentation);
			WriteVisibility(field.Visibility);
			if (field.Type!.IsFinal() ? !(field.Type is FuArrayStorageType) && field.Value is FuLiteralNull : field.Value == null) {
				WriteName(field);
				Write("!: ");
				WriteType(field.Type!);
			}
			else {
				if (field.Type!.IsFinal() && !field.IsAssignableStorage())
					Write("readonly ");
				WriteTypeAndName(field);
				if (this.GenFullCode)
					WriteVarInit(field);
			}
			WriteCharLine(';');
		}

		protected override void WriteMethod(FuMethod method)
		{
			WriteNewLine();
			WriteMethodDoc(method);
			WriteVisibility(method.Visibility);
			switch (method.CallType) {
			case FuCallType.Static:
				Write("static ");
				break;
			case FuCallType.Virtual:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Override:
				break;
			case FuCallType.Normal:
				break;
			case FuCallType.Sealed:
				break;
			default:
				throw new NotImplementedException();
			}
			WriteName(method);
			WriteChar('(');
			int i = 0;
			for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
				if (i > 0)
					Write(", ");
				WriteName(param!);
				if (param!.Value != null && !this.GenFullCode)
					WriteChar('?');
				Write(": ");
				WriteType(param!.Type!);
				if (param!.Value != null && this.GenFullCode)
					WriteVarInit(param!);
				i++;
			}
			Write("): ");
			WriteType(method.Type!);
			if (this.GenFullCode)
				WriteBody(method);
			else
				WriteCharLine(';');
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			if (!WriteBaseClass(klass, program))
				return;
			StartContainerType(klass);
			switch (klass.CallType) {
			case FuCallType.Normal:
				break;
			case FuCallType.Abstract:
				Write("abstract ");
				break;
			case FuCallType.Static:
			case FuCallType.Sealed:
				break;
			default:
				throw new NotImplementedException();
			}
			OpenJsClass(klass);
			if (NeedsConstructor(klass) || klass.CallType == FuCallType.Static) {
				if (klass.Constructor != null) {
					WriteDoc(klass.Constructor!.Documentation);
					WriteVisibility(klass.Constructor!.Visibility);
				}
				else if (klass.CallType == FuCallType.Static)
					Write("private ");
				if (this.GenFullCode)
					WriteConstructor(klass);
				else
					WriteLine("constructor();");
			}
			WriteMembers(klass, this.GenFullCode);
			CloseBlock();
		}

		protected override void WriteNamedType(string name)
		{
			Write(": ");
			Write(name);
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.System = program.System;
			CreateFile(null, outputFile);
			if (this.GenFullCode)
				WriteTopLevelNatives(program);
			WriteTypes(program);
			if (this.GenFullCode)
				WriteLib(program);
			CloseFile();
		}
	}

	public abstract class GenPySwift : GenBase
	{

		protected override void WriteDocPara(FuDocPara para, bool many)
		{
			if (many) {
				WriteNewLine();
				StartDocLine();
				WriteNewLine();
				StartDocLine();
			}
			foreach (FuDocInline inline in para.Children) {
				switch (inline) {
				case FuDocText text:
					Write(text.Text);
					break;
				case FuDocCode code:
					WriteChar('`');
					WriteDocCode(code.Text);
					WriteChar('`');
					break;
				case FuDocLine:
					WriteNewLine();
					StartDocLine();
					break;
				default:
					throw new NotImplementedException();
				}
			}
		}

		protected abstract string GetDocBullet();

		protected override void WriteDocList(FuDocList list)
		{
			WriteNewLine();
			foreach (FuDocPara item in list.Items) {
				Write(GetDocBullet());
				WriteDocPara(item, false);
				WriteNewLine();
			}
			StartDocLine();
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol is FuMember member) {
				if (member.IsStatic())
					WriteName(this.CurrentMethod!.Parent!);
				else
					Write("self");
				WriteChar('.');
			}
			WriteName(symbol);
		}

		internal override void VisitAggregateInitializer(FuAggregateInitializer expr)
		{
			Write("[ ");
			WriteCoercedLiterals(expr.Type!.AsClassType().GetElementType(), expr.Items);
			Write(" ]");
		}

		internal override void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Increment:
			case FuToken.Decrement:
				expr.Inner!.Accept(this, parent);
				break;
			default:
				base.VisitPrefixExpr(expr, parent);
				break;
			}
		}

		internal override void VisitPostfixExpr(FuPostfixExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Increment:
			case FuToken.Decrement:
				expr.Inner!.Accept(this, parent);
				break;
			default:
				base.VisitPostfixExpr(expr, parent);
				break;
			}
		}

		static bool IsPtr(FuExpr expr) => expr.Type is FuClassType klass && klass.Class.Id != FuId.StringClass && !(klass is FuStorageType);

		protected abstract string GetReferenceEqOp(bool not);

		protected override void WriteEqual(FuExpr? left, FuExpr right, FuPriority parent, bool not)
		{
			if (IsPtr(left!) || IsPtr(right))
				WriteEqualExpr(left, right, parent, GetReferenceEqOp(not));
			else
				base.WriteEqual(left, right, parent, not);
		}

		protected virtual void WriteExpr(FuExpr expr, FuPriority parent)
		{
			expr.Accept(this, parent);
		}

		protected virtual void WriteElementCoerced(FuType type, FuExpr value)
		{
			WriteCoerced(type, value, FuPriority.Argument);
		}

		protected void WriteListAppend(FuExpr obj, List<FuExpr> args)
		{
			WritePostfix(obj, ".append(");
			FuType elementType = obj.Type!.AsClassType().GetElementType();
			if (args.Count == 0)
				WriteNewStorage(elementType);
			else
				WriteElementCoerced(elementType, args[0]);
			WriteChar(')');
		}

		protected virtual bool VisitPreCall(FuCallExpr call) => false;

		protected bool VisitXcrement(FuExpr expr, bool postfix, bool write)
		{
			bool seen;
			switch (expr) {
			case FuVar def:
				return def.Value != null && VisitXcrement(def.Value!, postfix, write);
			case FuAggregateInitializer:
			case FuLiteral:
			case FuLambdaExpr:
				return false;
			case FuInterpolatedString interp:
				seen = false;
				foreach (FuInterpolatedPart part in interp.Parts)
					seen |= VisitXcrement(part.Argument, postfix, write);
				return seen;
			case FuSymbolReference symbol:
				return symbol.Left != null && VisitXcrement(symbol.Left!, postfix, write);
			case FuUnaryExpr unary:
				if (unary.Inner == null)
					return false;
				seen = VisitXcrement(unary.Inner!, postfix, write);
				if ((unary.Op == FuToken.Increment || unary.Op == FuToken.Decrement) && postfix == unary is FuPostfixExpr) {
					if (write) {
						WriteExpr(unary.Inner!, FuPriority.Assign);
						WriteLine(unary.Op == FuToken.Increment ? " += 1" : " -= 1");
					}
					seen = true;
				}
				return seen;
			case FuBinaryExpr binary:
				seen = VisitXcrement(binary.Left, postfix, write);
				if (binary.Op == FuToken.Is)
					return seen;
				if (binary.Op == FuToken.CondAnd || binary.Op == FuToken.CondOr)
					Debug.Assert(!VisitXcrement(binary.Right!, postfix, false));
				else
					seen |= VisitXcrement(binary.Right!, postfix, write);
				return seen;
			case FuSelectExpr select:
				seen = VisitXcrement(select.Cond, postfix, write);
				Debug.Assert(!VisitXcrement(select.OnTrue, postfix, false));
				Debug.Assert(!VisitXcrement(select.OnFalse, postfix, false));
				return seen;
			case FuCallExpr call:
				seen = VisitXcrement(call.Method, postfix, write);
				foreach (FuExpr arg in call.Arguments)
					seen |= VisitXcrement(arg, postfix, write);
				if (!postfix)
					seen |= VisitPreCall(call);
				return seen;
			default:
				throw new NotImplementedException();
			}
		}

		internal override void VisitExpr(FuExpr statement)
		{
			VisitXcrement(statement, false, true);
			if (!(statement is FuUnaryExpr unary) || (unary.Op != FuToken.Increment && unary.Op != FuToken.Decrement)) {
				WriteExpr(statement, FuPriority.Statement);
				WriteNewLine();
				if (statement is FuVar def)
					WriteInitCode(def);
			}
			VisitXcrement(statement, true, true);
			CleanupTemporaries();
		}

		protected override void EndStatement()
		{
			WriteNewLine();
		}

		protected abstract void OpenChild();

		protected abstract void CloseChild();

		protected override void WriteChild(FuStatement statement)
		{
			OpenChild();
			statement.AcceptStatement(this);
			CloseChild();
		}

		internal override void VisitBlock(FuBlock statement)
		{
			WriteStatements(statement.Statements);
		}

		bool OpenCond(string statement, FuExpr cond, FuPriority parent)
		{
			VisitXcrement(cond, false, true);
			Write(statement);
			WriteExpr(cond, parent);
			OpenChild();
			return VisitXcrement(cond, true, true);
		}

		protected virtual void WriteContinueDoWhile(FuExpr cond)
		{
			OpenCond("if ", cond, FuPriority.Argument);
			WriteLine("continue");
			CloseChild();
			VisitXcrement(cond, true, true);
			WriteLine("break");
		}

		protected virtual bool NeedCondXcrement(FuLoop loop) => loop.Cond != null;

		void EndBody(FuLoop loop)
		{
			if (loop is FuFor forLoop) {
				if (forLoop.IsRange)
					return;
				VisitOptionalStatement(forLoop.Advance);
			}
			if (NeedCondXcrement(loop))
				VisitXcrement(loop.Cond!, false, true);
		}

		internal override void VisitContinue(FuContinue statement)
		{
			if (statement.Loop is FuDoWhile doWhile)
				WriteContinueDoWhile(doWhile.Cond!);
			else {
				EndBody(statement.Loop);
				WriteLine("continue");
			}
		}

		void OpenWhileTrue()
		{
			Write("while ");
			VisitLiteralTrue();
			OpenChild();
		}

		protected abstract string GetIfNot();

		internal override void VisitDoWhile(FuDoWhile statement)
		{
			OpenWhileTrue();
			statement.Body.AcceptStatement(this);
			if (statement.Body.CompletesNormally()) {
				OpenCond(GetIfNot(), statement.Cond!, FuPriority.Primary);
				WriteLine("break");
				CloseChild();
				VisitXcrement(statement.Cond!, true, true);
			}
			CloseChild();
		}

		protected virtual void OpenWhile(FuLoop loop)
		{
			OpenCond("while ", loop.Cond!, FuPriority.Argument);
		}

		void CloseWhile(FuLoop loop)
		{
			loop.Body.AcceptStatement(this);
			if (loop.Body.CompletesNormally())
				EndBody(loop);
			CloseChild();
			if (NeedCondXcrement(loop)) {
				if (loop.HasBreak && VisitXcrement(loop.Cond!, true, false)) {
					Write("else");
					OpenChild();
					VisitXcrement(loop.Cond!, true, true);
					CloseChild();
				}
				else
					VisitXcrement(loop.Cond!, true, true);
			}
		}

		protected abstract void WriteForRange(FuVar iter, FuBinaryExpr cond, long rangeStep);

		internal override void VisitFor(FuFor statement)
		{
			if (statement.IsRange) {
				FuVar indVar = (FuVar) statement.Init!;
				Write("for ");
				if (statement.IsIndVarUsed)
					WriteName(indVar);
				else
					WriteChar('_');
				Write(" in ");
				FuBinaryExpr cond = (FuBinaryExpr) statement.Cond!;
				WriteForRange(indVar, cond, statement.RangeStep);
				WriteChild(statement.Body);
			}
			else {
				VisitOptionalStatement(statement.Init);
				if (statement.Cond != null)
					OpenWhile(statement);
				else
					OpenWhileTrue();
				CloseWhile(statement);
			}
		}

		protected abstract void WriteElseIf();

		internal override void VisitIf(FuIf statement)
		{
			if (TryWriteIfTryParse(statement))
				return;
			bool condPostXcrement = OpenCond("if ", statement.Cond, FuPriority.Argument);
			statement.OnTrue.AcceptStatement(this);
			CloseChild();
			if (statement.OnFalse == null && condPostXcrement && !statement.OnTrue.CompletesNormally())
				VisitXcrement(statement.Cond, true, true);
			else if (statement.OnFalse != null || condPostXcrement) {
				if (!condPostXcrement && statement.OnFalse is FuIf childIf && !VisitXcrement(childIf.Cond, false, false)) {
					WriteElseIf();
					VisitIf(childIf);
				}
				else {
					Write("else");
					OpenChild();
					VisitXcrement(statement.Cond, true, true);
					VisitOptionalStatement(statement.OnFalse);
					CloseChild();
				}
			}
		}

		protected abstract void WriteResultVar();

		internal override void VisitReturn(FuReturn statement)
		{
			if (statement.Value == null)
				WriteLine("return");
			else {
				VisitXcrement(statement.Value!, false, true);
				WriteTemporaries(statement.Value!);
				if (VisitXcrement(statement.Value!, true, false)) {
					WriteResultVar();
					Write(" = ");
					WriteCoercedExpr(this.CurrentMethod!.Type!, statement.Value!);
					WriteNewLine();
					VisitXcrement(statement.Value!, true, true);
					WriteLine("return result");
				}
				else {
					Write("return ");
					WriteCoercedExpr(this.CurrentMethod!.Type!, statement.Value!);
					WriteNewLine();
				}
				CleanupTemporaries();
			}
		}

		internal override void VisitWhile(FuWhile statement)
		{
			OpenWhile(statement);
			CloseWhile(statement);
		}
	}

	public class GenSwift : GenPySwift
	{

		FuSystem System = null!;

		bool ThrowException;

		bool ArrayRef;

		bool StringCharAt;

		bool StringIndexOf;

		bool StringPad;

		bool StringSubstring;

		readonly List<HashSet<string>> VarsAtIndent = new List<HashSet<string>>();

		readonly List<bool> VarBytesAtIndent = new List<bool>();

		protected override string GetTargetName() => "Swift";

		protected override void StartDocLine()
		{
			Write("/// ");
		}

		protected override void WriteDocCode(string s)
		{
			Write(s == "null" ? "nil" : s);
		}

		protected override string GetDocBullet() => "/// * ";

		protected override void WriteDoc(FuCodeDoc? doc)
		{
			if (doc != null)
				WriteContent(doc!);
		}

		void WriteCamelCaseNotKeyword(string name)
		{
			switch (name) {
			case "this":
				Write("self");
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
				WriteCamelCase(name);
				WriteChar('_');
				break;
			default:
				WriteCamelCase(name);
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType:
				Write(symbol.Name);
				break;
			case FuConst konst when konst.InMethod != null:
				WriteCamelCase(konst.InMethod!.Name);
				WritePascalCase(symbol.Name);
				if (konst.InMethodIndex > 0)
					VisitLiteralLong(konst.InMethodIndex, FuPriority.Primary);
				break;
			case FuVar:
			case FuMember:
				WriteCamelCaseNotKeyword(symbol.Name);
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol.Parent is FuForeach loop) {
				FuClassType klass = (FuClassType) loop.Collection.Type!;
				if (klass.Class.Id == FuId.StringClass) {
					Write("Int(");
					WriteCamelCaseNotKeyword(symbol.Name);
					Write(".value)");
					return;
				}
				FuType elementType = symbol == loop.First ? klass.GetElementType() : klass.GetValueType();
				if (elementType.Id == FuId.IntType) {
					Write("Int(");
					WriteCamelCaseNotKeyword(symbol.Name);
					WriteChar(')');
					return;
				}
			}
			base.WriteLocalName(symbol, parent);
		}

		protected override void WriteMemberOp(FuExpr left, FuSymbolReference? symbol)
		{
			if (left.Type != null && left.Type!.Nullable)
				WriteChar('!');
			WriteChar('.');
		}

		void OpenIndexing(FuExpr collection)
		{
			collection.Accept(this, FuPriority.Primary);
			if (collection.Type!.Nullable)
				WriteChar('!');
			WriteChar('[');
		}

		protected override FuId GetTypeId(FuType type, bool promote) => type.Id == FuId.IntType || (promote && type is FuRangeType) ? FuId.NIntType : type.Id;

		static bool IsArrayRef(FuArrayStorageType array) => array.Id != FuId.MainArgsType && (array.PtrTaken || array.GetElementType() is FuStorageType);

		void WriteArrayRef(FuType elementType)
		{
			this.ArrayRef = true;
			Write("ArrayRef<");
			WriteType(elementType);
			WriteChar('>');
		}

		void WriteClassName(FuClassType klass)
		{
			switch (klass.Class.Id) {
			case FuId.StringClass:
			case FuId.StringWriterClass:
				Write("String");
				break;
			case FuId.ArrayPtrClass:
				WriteArrayRef(klass.GetElementType());
				break;
			case FuId.ArrayStorageClass:
			case FuId.ListClass:
			case FuId.QueueClass:
			case FuId.StackClass:
				WriteChar('[');
				WriteType(klass.GetElementType());
				WriteChar(']');
				break;
			case FuId.ExceptionClass:
				WriteExceptionClass(klass.Class);
				break;
			case FuId.HashSetClass:
			case FuId.SortedSetClass:
				Write("Set<");
				WriteType(klass.GetElementType());
				WriteChar('>');
				break;
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
				WriteChar('[');
				WriteType(klass.GetKeyType());
				Write(": ");
				WriteType(klass.GetValueType());
				WriteChar(']');
				break;
			case FuId.OrderedDictionaryClass:
				NotSupported(klass, "OrderedDictionary");
				break;
			case FuId.JsonElementClass:
				Write("Any");
				break;
			case FuId.LockClass:
				Include("Foundation");
				Write("NSRecursiveLock");
				break;
			default:
				Write(klass.Class.Name);
				break;
			}
		}

		void WriteType(FuType type)
		{
			switch (type) {
			case FuNumericType:
				switch (type.Id) {
				case FuId.SByteRange:
					Write("Int8");
					break;
				case FuId.ByteRange:
					Write("UInt8");
					break;
				case FuId.ShortRange:
					Write("Int16");
					break;
				case FuId.UShortRange:
					Write("UInt16");
					break;
				case FuId.IntType:
					Write("Int32");
					break;
				case FuId.NIntType:
					Write("Int");
					break;
				case FuId.LongType:
					Write("Int64");
					break;
				case FuId.FloatType:
					Write("Float");
					break;
				case FuId.DoubleType:
					Write("Double");
					break;
				default:
					throw new NotImplementedException();
				}
				break;
			case FuEnum:
				Write(type.Id == FuId.BoolType ? "Bool" : type.Name);
				break;
			case FuArrayStorageType arrayStg:
				if (IsArrayRef(arrayStg))
					WriteArrayRef(arrayStg.GetElementType());
				else {
					WriteChar('[');
					WriteType(arrayStg.GetElementType());
					WriteChar(']');
				}
				break;
			case FuClassType klass:
				WriteClassName(klass);
				if (klass.Nullable)
					WriteChar('?');
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void WritePromotedType(FuType type)
		{
			if (type.Id == FuId.IntType)
				Write("Int");
			else
				WriteType(type);
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteName(value);
			if (!value.Type!.IsFinal() || value.IsAssignableStorage()) {
				Write(": ");
				WritePromotedType(value.Type!);
			}
		}

		internal override void VisitLiteralNull()
		{
			Write("nil");
		}

		void WriteUnwrapped(FuExpr expr, FuPriority parent, bool substringOk)
		{
			if (expr.Type!.Nullable) {
				expr.Accept(this, FuPriority.Primary);
				WriteChar('!');
			}
			else if (!substringOk && expr is FuCallExpr call && call.Method.Symbol!.Id == FuId.StringSubstring)
				WriteCall("String", expr);
			else
				expr.Accept(this, parent);
		}

		protected override void WritePrintfPartFormat(FuInterpolatedPart part)
		{
			if (part.Argument.Type is FuClassType)
				WriteChar('@');
			else
				base.WritePrintfPartFormat(part);
		}

		void WriteSwiftInterpolatedStringArg(FuInterpolatedPart part, bool substringOk)
		{
			if (part.WidthExpr != null && part.Argument.Type is FuClassType) {
				Include("Foundation");
				this.StringPad = true;
				Write("fuStringPad(");
				WriteUnwrapped(part.Argument, FuPriority.Argument, substringOk);
				Write(", ");
				part.WidthExpr!.Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
			else
				WriteUnwrapped(part.Argument, FuPriority.Argument, substringOk);
		}

		protected override void WriteInterpolatedStringArg(FuInterpolatedPart part)
		{
			WriteSwiftInterpolatedStringArg(part, false);
		}

		void WriteInterpolatedString(FuInterpolatedString expr, bool newLine)
		{
			if (expr.Parts.Exists(part => part.Argument.Type is FuNumericType && (part.WidthExpr != null || part.Format != ' ' || part.Precision >= 0))) {
				Include("Foundation");
				Write("String(format: ");
				WritePrintf(expr, newLine);
			}
			else {
				WriteChar('"');
				foreach (FuInterpolatedPart part in expr.Parts) {
					Write(part.Prefix);
					Write("\\(");
					WriteSwiftInterpolatedStringArg(part, true);
					WriteChar(')');
				}
				Write(expr.Suffix);
				if (newLine)
					Write("\\n");
				WriteChar('"');
			}
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			WriteInterpolatedString(expr, false);
		}

		static bool IsIntIndexing(FuExpr expr)
		{
			if (expr.Type!.Id != FuId.IntType)
				return false;
			if (expr is FuUnaryExpr unary && (unary.Op == FuToken.Increment || unary.Op == FuToken.Decrement))
				expr = unary.Inner!;
			return expr.IsIndexing();
		}

		protected override void WriteCoercedInternal(FuType type, FuExpr expr, FuPriority parent)
		{
			if ((type is FuNumericType && !(expr is FuLiteral) && GetTypeId(type, false) != GetTypeId(expr.Type!, expr is FuBinaryExpr && !expr.IsIndexing())) || IsIntIndexing(expr)) {
				WritePromotedType(type);
				WriteChar('(');
				if (type is FuIntegerType && expr is FuCallExpr call && call.Method.Symbol!.Id == FuId.MathTruncate)
					call.Arguments[0].Accept(this, FuPriority.Argument);
				else
					expr.Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
			else if (expr.Type!.Id == FuId.MainArgsType)
				WriteCall("ArrayRef<String>", expr);
			else if (!type.Nullable)
				WriteUnwrapped(expr, parent, false);
			else
				expr.Accept(this, parent);
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WriteUnwrapped(expr, FuPriority.Primary, true);
			Write(".count");
		}

		protected override void WriteArrayLength(FuExpr expr, FuPriority parent)
		{
			WritePostfix(expr, ".count");
		}

		protected override void WriteCharAt(FuBinaryExpr expr)
		{
			this.StringCharAt = true;
			Write("fuStringCharAt(");
			WriteUnwrapped(expr.Left, FuPriority.Argument, false);
			Write(", ");
			expr.Right!.Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Include("Foundation");
				Write("stderr");
				break;
			case FuId.ConsoleOut:
				Include("Foundation");
				Write("stdout");
				break;
			case FuId.MathNaN:
				Write("Float.nan");
				break;
			case FuId.MathNegativeInfinity:
				Write("-Float.infinity");
				break;
			case FuId.MathPositiveInfinity:
				Write("Float.infinity");
				break;
			default:
				base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		protected override string GetReferenceEqOp(bool not) => not ? " !== " : " === ";

		void WriteStringContains(FuExpr obj, string name, List<FuExpr> args)
		{
			WriteUnwrapped(obj, FuPriority.Primary, true);
			WriteChar('.');
			Write(name);
			WriteChar('(');
			WriteUnwrapped(args[0], FuPriority.Argument, true);
			WriteChar(')');
		}

		void WriteRange(FuExpr startIndex, FuExpr length)
		{
			WriteCoerced(this.System.IntType, startIndex, FuPriority.Shift);
			Write("..<");
			WriteAdd(startIndex, length);
		}

		protected override void WriteElementCoerced(FuType type, FuExpr value)
		{
			if (type.Id != FuId.IntType)
				WriteCoerced(type, value, FuPriority.Argument);
			else if (IsIntIndexing(value))
				value.Accept(this, FuPriority.Argument);
			else
				WriteCall("Int32", value);
		}

		void WriteToTextWriter(FuExpr obj)
		{
			Write("to: &");
			obj.Accept(this, FuPriority.Primary);
			WriteChar(')');
		}

		void WriteUnicodeScalar(FuExpr expr)
		{
			WriteCall("Unicode.Scalar", expr);
			if (expr.Type!.Id != FuId.ByteRange)
				WriteChar('!');
		}

		bool AddVar(string name)
		{
			HashSet<string> vars = this.VarsAtIndent[this.Indent];
			if (vars.Contains(name))
				return false;
			vars.Add(name);
			return true;
		}

		void WriteNewRegex(List<FuExpr> args, int argIndex)
		{
			FuExpr pattern = args[argIndex];
			if (pattern is FuLiteralString literal) {
				WriteChar('#');
				WriteRegexLiteral(literal.Value);
				WriteChar('#');
			}
			else {
				Write("try Regex(");
				WriteUnwrapped(pattern, FuPriority.Argument, false);
				WriteChar(')');
			}
			WriteRegexOptions(args, "", "", "", ".ignoresCase()", ".anchorsMatchLineEndings()", ".dotMatchesNewlines()");
		}

		void WriteJsonElementIs(FuExpr obj, string name, FuPriority parent)
		{
			if (parent > FuPriority.Equality)
				WriteChar('(');
			obj.Accept(this, FuPriority.Equality);
			Write(" is ");
			Write(name);
			if (parent > FuPriority.Equality)
				WriteChar(')');
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ListSortAll:
				if (obj == null) {
					if (method.IsStatic()) {
						WriteName(this.CurrentMethod!.Parent!);
						WriteChar('.');
					}
				}
				else if (IsReferenceTo(obj!, FuId.BasePtr))
					Write("super.");
				else {
					obj!.Accept(this, FuPriority.Primary);
					WriteMemberOp(obj!, null);
				}
				WriteName(method);
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.ClassToString:
				obj!.Accept(this, FuPriority.Primary);
				WriteMemberOp(obj!, null);
				Write("description");
				break;
			case FuId.EnumFromInt:
				Write(type.Name);
				Write("(rawValue: ");
				args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.EnumHasFlag:
				WriteMethodCall(obj!, "contains", args[0]);
				break;
			case FuId.EnumToInt:
				WritePostfix(obj!, ".rawValue");
				break;
			case FuId.StringContains:
				WriteStringContains(obj!, "contains", args);
				break;
			case FuId.StringEndsWith:
				WriteStringContains(obj!, "hasSuffix", args);
				break;
			case FuId.StringIndexOf:
				Include("Foundation");
				this.StringIndexOf = true;
				Write("fuStringIndexOf(");
				WriteUnwrapped(obj!, FuPriority.Argument, true);
				Write(", ");
				WriteUnwrapped(args[0], FuPriority.Argument, true);
				if (args.Count == 2) {
					Write(", ");
					args[1].Accept(this, FuPriority.Argument);
				}
				WriteChar(')');
				break;
			case FuId.StringLastIndexOf:
				Include("Foundation");
				this.StringIndexOf = true;
				Write("fuStringIndexOf(");
				WriteUnwrapped(obj!, FuPriority.Argument, true);
				Write(", ");
				WriteUnwrapped(args[0], FuPriority.Argument, true);
				Write(", 0, [.literal, .backwards])");
				break;
			case FuId.StringReplace:
				WriteUnwrapped(obj!, FuPriority.Primary, true);
				Write(".replacingOccurrences(of: ");
				WriteUnwrapped(args[0], FuPriority.Argument, true);
				Write(", with: ");
				WriteUnwrapped(args[1], FuPriority.Argument, true);
				WriteChar(')');
				break;
			case FuId.StringStartsWith:
				WriteStringContains(obj!, "hasPrefix", args);
				break;
			case FuId.StringSubstring:
				if (args[0].IsLiteralZero())
					WriteUnwrapped(obj!, FuPriority.Primary, true);
				else {
					this.StringSubstring = true;
					Write("fuStringSubstring(");
					WriteUnwrapped(obj!, FuPriority.Argument, false);
					Write(", ");
					WriteCoerced(this.System.IntType, args[0], FuPriority.Argument);
					WriteChar(')');
				}
				if (args.Count == 2) {
					Write(".prefix(");
					WriteCoerced(this.System.IntType, args[1], FuPriority.Argument);
					WriteChar(')');
				}
				break;
			case FuId.StringToLower:
				WritePostfix(obj!, ".lowercased()");
				break;
			case FuId.StringToUpper:
				WritePostfix(obj!, ".uppercased()");
				break;
			case FuId.ArrayContains:
			case FuId.ListContains:
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
				WritePostfix(obj!, ".contains(");
				WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				OpenIndexing(args[1]);
				WriteRange(args[2], args[3]);
				Write("] = ");
				OpenIndexing(obj!);
				WriteRange(args[0], args[3]);
				WriteChar(']');
				break;
			case FuId.ArrayFillAll:
				obj!.Accept(this, FuPriority.Assign);
				if (obj!.Type is FuArrayStorageType array && !IsArrayRef(array)) {
					Write(" = [");
					WriteType(array.GetElementType());
					Write("](repeating: ");
					WriteElementCoerced(array.GetElementType(), args[0]);
					Write(", count: ");
					VisitLiteralLong(array.Length, FuPriority.Argument);
					WriteChar(')');
				}
				else {
					Write(".fill(");
					WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
					WriteChar(')');
				}
				break;
			case FuId.ArrayFillPart:
				if (obj!.Type is FuArrayStorageType array2 && !IsArrayRef(array2)) {
					OpenIndexing(obj!);
					WriteRange(args[1], args[2]);
					Write("] = ArraySlice(repeating: ");
					WriteElementCoerced(array2.GetElementType(), args[0]);
					Write(", count: ");
					WriteCoerced(this.System.IntType, args[2], FuPriority.Argument);
					WriteChar(')');
				}
				else {
					obj!.Accept(this, FuPriority.Primary);
					WriteMemberOp(obj!, null);
					Write("fill(");
					WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
					Write(", ");
					WriteCoerced(this.System.IntType, args[1], FuPriority.Argument);
					Write(", ");
					WriteCoerced(this.System.IntType, args[2], FuPriority.Argument);
					WriteChar(')');
				}
				break;
			case FuId.ArraySortAll:
				WritePostfix(obj!, "[0..<");
				FuArrayStorageType array3 = (FuArrayStorageType) obj!.Type!;
				VisitLiteralLong(array3.Length, FuPriority.Primary);
				Write("].sort()");
				break;
			case FuId.ArraySortPart:
			case FuId.ListSortPart:
				OpenIndexing(obj!);
				WriteRange(args[0], args[1]);
				Write("].sort()");
				break;
			case FuId.ListAdd:
			case FuId.QueueEnqueue:
			case FuId.StackPush:
				WriteListAppend(obj!, args);
				break;
			case FuId.ListAddRange:
				obj!.Accept(this, FuPriority.Assign);
				Write(" += ");
				args[0].Accept(this, FuPriority.Argument);
				break;
			case FuId.ListAll:
				WritePostfix(obj!, ".allSatisfy ");
				args[0].Accept(this, FuPriority.Argument);
				break;
			case FuId.ListAny:
				WritePostfix(obj!, ".contains ");
				args[0].Accept(this, FuPriority.Argument);
				break;
			case FuId.ListClear:
			case FuId.QueueClear:
			case FuId.StackClear:
			case FuId.HashSetClear:
			case FuId.SortedSetClear:
			case FuId.DictionaryClear:
			case FuId.SortedDictionaryClear:
				WritePostfix(obj!, ".removeAll()");
				break;
			case FuId.ListIndexOf:
				if (parent > FuPriority.Rel)
					WriteChar('(');
				WritePostfix(obj!, ".firstIndex(of: ");
				WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
				Write(") ?? -1");
				if (parent > FuPriority.Rel)
					WriteChar(')');
				break;
			case FuId.ListInsert:
				WritePostfix(obj!, ".insert(");
				FuType elementType = obj!.Type!.AsClassType().GetElementType();
				if (args.Count == 1)
					WriteNewStorage(elementType);
				else
					WriteElementCoerced(elementType, args[1]);
				Write(", at: ");
				WriteCoerced(this.System.IntType, args[0], FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ListLast:
			case FuId.StackPeek:
				WritePostfix(obj!, ".last!");
				break;
			case FuId.ListRemoveAt:
				WritePostfix(obj!, ".remove(at: ");
				WriteCoerced(this.System.IntType, args[0], FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ListRemoveRange:
				WritePostfix(obj!, ".removeSubrange(");
				WriteRange(args[0], args[1]);
				WriteChar(')');
				break;
			case FuId.QueueDequeue:
				WritePostfix(obj!, ".removeFirst()");
				break;
			case FuId.QueuePeek:
				WritePostfix(obj!, ".first!");
				break;
			case FuId.StackPop:
				WritePostfix(obj!, ".removeLast()");
				break;
			case FuId.HashSetAdd:
			case FuId.SortedSetAdd:
				WritePostfix(obj!, ".insert(");
				WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.HashSetRemove:
			case FuId.SortedSetRemove:
				WritePostfix(obj!, ".remove(");
				WriteElementCoerced(obj!.Type!.AsClassType().GetElementType(), args[0]);
				WriteChar(')');
				break;
			case FuId.DictionaryAdd:
				WriteDictionaryAdd(obj!, args);
				break;
			case FuId.DictionaryContainsKey:
			case FuId.SortedDictionaryContainsKey:
				if (parent > FuPriority.And)
					WriteChar('(');
				WriteIndexing(obj!, args[0]);
				Write(" != nil");
				if (parent > FuPriority.And)
					WriteChar(')');
				break;
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryRemove:
				WritePostfix(obj!, ".removeValue(forKey: ");
				args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.TextWriterFlush:
				WriteCall("fflush", obj!);
				break;
			case FuId.TextWriterWrite:
				if (IsConsoleStream(obj!)) {
					Write("fputs(");
					if (args[0].Type is FuStringType)
						WriteUnwrapped(args[0], FuPriority.Primary, true);
					else
						WriteCall("String", args[0]);
					Write(", ");
					obj!.Accept(this, FuPriority.Argument);
					WriteChar(')');
				}
				else {
					if (args[0].Type is FuStringType) {
						args[0].Accept(this, FuPriority.Primary);
						WriteMemberOp(obj!, null);
						Write("write(");
					}
					else {
						Write("print(");
						WriteUnwrapped(args[0], FuPriority.Argument, true);
						Write(", terminator: \"\", ");
					}
					WriteToTextWriter(obj!);
				}
				break;
			case FuId.TextWriterWriteChar:
			case FuId.TextWriterWriteCodePoint:
				if (IsConsoleStream(obj!)) {
					Write("fputs(String(");
					WriteUnicodeScalar(args[0]);
					Write("), ");
					obj!.Accept(this, FuPriority.Argument);
					WriteChar(')');
				}
				else {
					WriteUnicodeScalar(args[0]);
					Write(".write(");
					WriteToTextWriter(obj!);
				}
				break;
			case FuId.TextWriterWriteLine:
				if (IsConsoleStream(obj!)) {
					if (args.Count == 0)
						Write("putc(10");
					else {
						Write("fputs(");
						if (args[0] is FuLiteralString literal) {
							WriteChar('"');
							Write(literal.Value);
							Write("\\n\"");
						}
						else if (args[0] is FuInterpolatedString interpolated)
							WriteInterpolatedString(interpolated, true);
						else {
							Write("\"\\(");
							WriteUnwrapped(args[0], FuPriority.Primary, true);
							Write(")\\n\"");
						}
					}
					Write(", ");
					obj!.Accept(this, FuPriority.Argument);
					WriteChar(')');
				}
				else {
					if (args.Count == 0)
						Write("\"\\n\".write(");
					else {
						Write("print(");
						WriteUnwrapped(args[0], FuPriority.Argument, true);
						Write(", ");
					}
					WriteToTextWriter(obj!);
				}
				break;
			case FuId.ConsoleReadLine:
				Write("readLine()!");
				break;
			case FuId.ConsoleWrite:
				Write("print(");
				WriteUnwrapped(args[0], FuPriority.Argument, true);
				Write(", terminator: \"\")");
				break;
			case FuId.ConsoleWriteLine:
				Write("print(");
				if (args.Count == 1)
					WriteUnwrapped(args[0], FuPriority.Argument, true);
				WriteChar(')');
				break;
			case FuId.StringWriterClear:
				obj!.Accept(this, FuPriority.Assign);
				Write(" = \"\"");
				break;
			case FuId.StringWriterToString:
				obj!.Accept(this, parent);
				break;
			case FuId.BitConverterInt32BitsToSingle:
				Write("Float(bitPattern: UInt32(bitPattern: ");
				if (IsIntIndexing(args[0]))
					args[0].Accept(this, FuPriority.Argument);
				else
					WriteCall("Int32", args[0]);
				Write("))");
				break;
			case FuId.BitConverterInt64BitsToDouble:
				Write("Double(bitPattern: UInt64(bitPattern: ");
				args[0].Accept(this, FuPriority.Argument);
				Write("))");
				break;
			case FuId.BitConverterSingleToInt32Bits:
				Write("Int(Int32(bitPattern: (");
				args[0].Accept(this, FuPriority.Argument);
				Write(").bitPattern))");
				break;
			case FuId.BitConverterDoubleToInt64Bits:
				Write("Int64(bitPattern: (");
				args[0].Accept(this, FuPriority.Argument);
				Write(").bitPattern)");
				break;
			case FuId.ConvertToBase64String:
				Write("Data(");
				OpenIndexing(args[0]);
				WriteRange(args[1], args[2]);
				Write("]).base64EncodedString()");
				break;
			case FuId.UTF8GetByteCount:
				WriteUnwrapped(args[0], FuPriority.Primary, true);
				Write(".utf8.count");
				break;
			case FuId.UTF8GetBytesAlloc:
				this.ArrayRef = true;
				Write("ArrayRef<UInt8>([UInt8](");
				WriteUnwrapped(args[0], FuPriority.Primary, true);
				Write(".utf8))");
				break;
			case FuId.UTF8GetBytesCopy:
				if (AddVar("fubytes"))
					Write(this.VarBytesAtIndent[this.Indent] ? "var " : "let ");
				Write("fubytes = [UInt8](");
				WriteUnwrapped(args[0], FuPriority.Primary, true);
				WriteLine(".utf8)");
				OpenIndexing(args[1]);
				WriteCoerced(this.System.IntType, args[2], FuPriority.Shift);
				if (args[2].IsLiteralZero())
					Write("..<");
				else {
					Write(" ..< ");
					WriteCoerced(this.System.IntType, args[2], FuPriority.Add);
					Write(" + ");
				}
				WriteLine("fubytes.count] = fubytes[...]");
				break;
			case FuId.UTF8GetString:
				Write("String(decoding: ");
				OpenIndexing(args[0]);
				WriteRange(args[1], args[2]);
				Write("], as: UTF8.self)");
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				Include("Foundation");
				Write("ProcessInfo.processInfo.environment[");
				WriteUnwrapped(args[0], FuPriority.Argument, false);
				WriteChar(']');
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				Include("Foundation");
				Write("Int64(Date.now.timeIntervalSince1970 * 1000)");
				break;
			case FuId.RegexCompile:
				WriteNewRegex(args, 0);
				break;
			case FuId.RegexIsMatchStr:
				WriteUnwrapped(args[0], FuPriority.Primary, true);
				Write(".contains(");
				WriteNewRegex(args, 1);
				WriteChar(')');
				break;
			case FuId.RegexIsMatchRegex:
				WriteUnwrapped(args[0], FuPriority.Primary, true);
				WriteCall(".contains", obj!);
				break;
			case FuId.JsonElementParse:
				Include("Foundation");
				Write("try! JSONSerialization.jsonObject(with: ");
				WritePostfix(args[0], ".data(using: .utf8)!, options: .fragmentsAllowed)");
				break;
			case FuId.JsonElementIsObject:
				WriteJsonElementIs(obj!, "[String: Any]", parent);
				break;
			case FuId.JsonElementIsArray:
				WriteJsonElementIs(obj!, "[Any]", parent);
				break;
			case FuId.JsonElementIsString:
				WriteJsonElementIs(obj!, "String", parent);
				break;
			case FuId.JsonElementIsNumber:
				WriteJsonElementIs(obj!, "Double", parent);
				break;
			case FuId.JsonElementIsBoolean:
				WriteJsonElementIs(obj!, "Bool", parent);
				break;
			case FuId.JsonElementIsNull:
				WriteJsonElementIs(obj!, "NSNull", parent);
				break;
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				obj!.Accept(this, FuPriority.Equality);
				Write(" as! ");
				WriteType(type);
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.MathMethod:
			case FuId.MathLog2:
				Include("Foundation");
				WriteCamelCase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathAbs:
			case FuId.MathMax:
			case FuId.MathMin:
				WriteCamelCase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathCeiling:
				Include("Foundation");
				WriteCall("ceil", args[0]);
				break;
			case FuId.MathClamp:
				Write("min(max(");
				WriteClampAsMinMax(args);
				break;
			case FuId.MathFusedMultiplyAdd:
				Include("Foundation");
				WriteCall("fma", args[0], args[1], args[2]);
				break;
			case FuId.MathIsFinite:
				WritePostfix(args[0], ".isFinite");
				break;
			case FuId.MathIsInfinity:
				WritePostfix(args[0], ".isInfinite");
				break;
			case FuId.MathIsNaN:
				WritePostfix(args[0], ".isNaN");
				break;
			case FuId.MathRound:
				WritePostfix(args[0], ".rounded()");
				break;
			case FuId.MathSqrt:
				if (args[0].Type is FuIntegerType)
					WriteCall("Float", args[0]);
				else
					args[0].Accept(this, FuPriority.Primary);
				Write(".squareRoot()");
				break;
			case FuId.MathTruncate:
				Include("Foundation");
				WriteCall("trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteNewArrayStorage(FuArrayStorageType array)
		{
			if (IsArrayRef(array))
				base.WriteNewArrayStorage(array);
			else {
				WriteChar('[');
				WriteType(array.GetElementType());
				Write("](repeating: ");
				WriteDefaultValue(array.GetElementType());
				Write(", count: ");
				VisitLiteralLong(array.Length, FuPriority.Argument);
				WriteChar(')');
			}
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			WriteClassName(klass);
			Write("()");
		}

		void WriteDefaultValue(FuType type)
		{
			switch (type) {
			case FuNumericType:
				WriteChar('0');
				break;
			case FuEnum enu:
				if (enu.Id == FuId.BoolType)
					Write("false");
				else {
					WriteName(enu);
					WriteChar('.');
					WriteName(enu.GetFirstValue());
				}
				break;
			case FuStringType when !type.Nullable:
				Write("\"\"");
				break;
			case FuArrayStorageType array:
				WriteNewArrayStorage(array);
				break;
			default:
				Write("nil");
				break;
			}
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			WriteArrayRef(elementType);
			WriteChar('(');
			switch (elementType) {
			case FuArrayStorageType:
				Write("factory: { ");
				WriteNewStorage(elementType);
				Write(" }");
				break;
			case FuStorageType klass:
				Write("factory: ");
				WriteName(klass.Class);
				Write(".init");
				break;
			default:
				Write("repeating: ");
				WriteDefaultValue(elementType);
				break;
			}
			Write(", count: ");
			lengthExpr.Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		internal override void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent)
		{
			if (expr.Op == FuToken.Tilde && expr.Type is FuEnumFlags) {
				Write(expr.Type!.Name);
				Write("(rawValue: ~");
				WritePostfix(expr.Inner!, ".rawValue)");
			}
			else
				base.VisitPrefixExpr(expr, parent);
		}

		protected override void WriteIndexingExpr(FuBinaryExpr expr, FuPriority parent)
		{
			OpenIndexing(expr.Left);
			FuClassType klass = (FuClassType) expr.Left.Type!;
			FuType indexType;
			switch (klass.Class.Id) {
			case FuId.ArrayPtrClass:
			case FuId.ArrayStorageClass:
			case FuId.ListClass:
				indexType = this.System.IntType;
				break;
			default:
				indexType = klass.GetKeyType();
				break;
			}
			WriteCoerced(indexType, expr.Right!, FuPriority.Argument);
			WriteChar(']');
			if (parent != FuPriority.Assign && expr.Left.Type is FuClassType dict && dict.Class.TypeParameterCount == 2)
				WriteChar('!');
		}

		protected override void WriteBinaryOperand(FuExpr expr, FuPriority parent, FuBinaryExpr binary)
		{
			if (expr.Type!.Id != FuId.BoolType) {
				if (binary.Op == FuToken.Plus && binary.Type!.Id == FuId.StringStorageType) {
					WriteUnwrapped(expr, parent, true);
					return;
				}
				switch (binary.Op) {
				case FuToken.Plus:
				case FuToken.Minus:
				case FuToken.Asterisk:
				case FuToken.Slash:
				case FuToken.Mod:
				case FuToken.And:
				case FuToken.Or:
				case FuToken.Xor:
				case FuToken.ShiftLeft when expr == binary.Left:
				case FuToken.ShiftRight when expr == binary.Left:
					if (!(expr is FuLiteral)) {
						FuType type = this.System.PromoteNumericTypes(binary.Left.Type!, binary.Right!.Type!);
						if (type != expr.Type || IsIntIndexing(expr)) {
							WriteCoerced(type, expr, parent);
							return;
						}
					}
					break;
				case FuToken.Equal:
				case FuToken.NotEqual:
				case FuToken.Less:
				case FuToken.LessOrEqual:
				case FuToken.Greater:
				case FuToken.GreaterOrEqual:
					FuType? typeComp = this.System.PromoteFloatingTypes(binary.Left.Type!, binary.Right!.Type!);
					if (typeComp != null && typeComp != expr.Type) {
						WriteCoerced(typeComp!, expr, parent);
						return;
					}
					break;
				default:
					break;
				}
			}
			expr.Accept(this, parent);
		}

		void WriteEnumFlagsAnd(FuExpr left, string method, string notMethod, FuExpr right)
		{
			if (right is FuPrefixExpr negation && negation.Op == FuToken.Tilde)
				WriteMethodCall(left, notMethod, negation.Inner!);
			else
				WriteMethodCall(left, method, right);
		}

		FuExpr WriteAssignNested(FuBinaryExpr expr)
		{
			if (expr.Right is FuBinaryExpr rightBinary && rightBinary.HasSideEffect()) {
				VisitBinaryExpr(rightBinary, FuPriority.Statement);
				WriteNewLine();
				return rightBinary.Left;
			}
			return expr.Right!;
		}

		void WriteSwiftAssign(FuBinaryExpr expr, FuExpr right)
		{
			expr.Left.Accept(this, FuPriority.Assign);
			WriteChar(' ');
			Write(expr.GetOpString());
			WriteChar(' ');
			if (IsIntIndexing(expr.Left)) {
				if (IsIntIndexing(right))
					right.Accept(this, FuPriority.Argument);
				else
					WriteCall("Int32", right);
			}
			else if (right is FuLiteralNull && expr.Left is FuBinaryExpr leftBinary && leftBinary.Op == FuToken.LeftBracket && leftBinary.Left.Type is FuClassType dict && dict.Class.TypeParameterCount == 2) {
				WriteType(dict.GetValueType());
				Write(".none");
			}
			else
				WriteCoerced(expr.Type!, right, FuPriority.Argument);
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			FuExpr right;
			switch (expr.Op) {
			case FuToken.ShiftLeft:
				WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Primary, " << ", FuPriority.Primary);
				break;
			case FuToken.ShiftRight:
				WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Primary, " >> ", FuPriority.Primary);
				break;
			case FuToken.And:
				if (expr.Type!.Id == FuId.BoolType)
					WriteCall("{ a, b in a && b }", expr.Left, expr.Right);
				else if (expr.Type is FuEnumFlags)
					WriteEnumFlagsAnd(expr.Left, "intersection", "subtracting", expr.Right!);
				else
					WriteBinaryExpr(expr, parent > FuPriority.Mul, FuPriority.Mul, " & ", FuPriority.Primary);
				break;
			case FuToken.Or:
				if (expr.Type!.Id == FuId.BoolType)
					WriteCall("{ a, b in a || b }", expr.Left, expr.Right);
				else if (expr.Type is FuEnumFlags)
					WriteMethodCall(expr.Left, "union", expr.Right!);
				else
					WriteBinaryExpr(expr, parent > FuPriority.Add, FuPriority.Add, " | ", FuPriority.Mul);
				break;
			case FuToken.Xor:
				if (expr.Type!.Id == FuId.BoolType)
					WriteEqual(expr.Left, expr.Right!, parent, true);
				else if (expr.Type is FuEnumFlags)
					WriteMethodCall(expr.Left, "symmetricDifference", expr.Right!);
				else
					WriteBinaryExpr(expr, parent > FuPriority.Add, FuPriority.Add, " ^ ", FuPriority.Mul);
				break;
			case FuToken.Assign:
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				WriteSwiftAssign(expr, WriteAssignNested(expr));
				break;
			case FuToken.AndAssign:
				right = WriteAssignNested(expr);
				if (expr.Type!.Id == FuId.BoolType) {
					Write("if ");
					if (right is FuPrefixExpr negation && negation.Op == FuToken.ExclamationMark) {
						negation.Inner!.Accept(this, FuPriority.Argument);
					}
					else {
						WriteChar('!');
						right.Accept(this, FuPriority.Primary);
					}
					OpenChild();
					expr.Left.Accept(this, FuPriority.Assign);
					WriteLine(" = false");
					this.Indent--;
					WriteChar('}');
				}
				else if (expr.Type is FuEnumFlags)
					WriteEnumFlagsAnd(expr.Left, "formIntersection", "subtract", right);
				else
					WriteSwiftAssign(expr, right);
				break;
			case FuToken.OrAssign:
				right = WriteAssignNested(expr);
				if (expr.Type!.Id == FuId.BoolType) {
					Write("if ");
					right.Accept(this, FuPriority.Argument);
					OpenChild();
					expr.Left.Accept(this, FuPriority.Assign);
					WriteLine(" = true");
					this.Indent--;
					WriteChar('}');
				}
				else if (expr.Type is FuEnumFlags)
					WriteMethodCall(expr.Left, "formUnion", right);
				else
					WriteSwiftAssign(expr, right);
				break;
			case FuToken.XorAssign:
				right = WriteAssignNested(expr);
				if (expr.Type!.Id == FuId.BoolType) {
					expr.Left.Accept(this, FuPriority.Assign);
					Write(" = ");
					expr.Left.Accept(this, FuPriority.Equality);
					Write(" != ");
					expr.Right!.Accept(this, FuPriority.Equality);
				}
				else if (expr.Type is FuEnumFlags)
					WriteMethodCall(expr.Left, "formSymmetricDifference", right);
				else
					WriteSwiftAssign(expr, right);
				break;
			default:
				base.VisitBinaryExpr(expr, parent);
				break;
			}
		}

		protected override void WriteResource(string name, int length)
		{
			Write("FuResource.");
			WriteResourceName(name);
		}

		static bool Throws(FuExpr expr)
		{
			switch (expr) {
			case FuVar:
			case FuLiteral:
			case FuLambdaExpr:
				return false;
			case FuAggregateInitializer init:
				return init.Items.Exists(field => Throws(field));
			case FuInterpolatedString interp:
				return interp.Parts.Exists(part => Throws(part.Argument));
			case FuSymbolReference symbol:
				return symbol.Left != null && Throws(symbol.Left!);
			case FuUnaryExpr unary:
				return unary.Inner != null && Throws(unary.Inner!);
			case FuBinaryExpr binary:
				return Throws(binary.Left) || Throws(binary.Right!);
			case FuSelectExpr select:
				return Throws(select.Cond) || Throws(select.OnTrue) || Throws(select.OnFalse);
			case FuCallExpr call:
				FuMethod method = (FuMethod) call.Method.Symbol!;
				return method.Throws.Count > 0 || (call.Method.Left != null && Throws(call.Method.Left!)) || call.Arguments.Exists(arg => Throws(arg));
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteExpr(FuExpr expr, FuPriority parent)
		{
			if (Throws(expr))
				Write("try ");
			base.WriteExpr(expr, parent);
		}

		protected override void WriteCoercedExpr(FuType type, FuExpr expr)
		{
			if (Throws(expr))
				Write("try ");
			base.WriteCoercedExpr(type, expr);
		}

		protected override void StartTemporaryVar(FuType type)
		{
			Write("var ");
		}

		protected override void WriteTryParseStatement(FuCallExpr call, FuStatement? onParsed, FuStatement? onFailure)
		{
			Write("if let fuparsed = ");
			WritePromotedType(call.Method.Left!.Type!);
			WriteChar('(');
			WriteUnwrapped(call.Arguments[0], FuPriority.Argument, true);
			if (call.Arguments.Count == 2) {
				Write(", radix: ");
				call.Arguments[1].Accept(this, FuPriority.Argument);
			}
			Write(") ");
			OpenBlock();
			call.Method.Left!.Accept(this, FuPriority.Assign);
			WriteLine(" = fuparsed");
			EndTryParse(call, onParsed, "else ", onFailure);
		}

		internal override void VisitExpr(FuExpr statement)
		{
			WriteTemporaries(statement);
			if (statement is FuCallExpr && statement.Type!.Id != FuId.VoidType) {
				if (TryWriteTryParse(statement, null, null))
					return;
				Write("_ = ");
			}
			base.VisitExpr(statement);
		}

		void InitVarsAtIndent()
		{
			while (this.VarsAtIndent.Count <= this.Indent) {
				this.VarsAtIndent.Add(new HashSet<string>());
				this.VarBytesAtIndent.Add(false);
			}
			this.VarsAtIndent[this.Indent].Clear();
			this.VarBytesAtIndent[this.Indent] = false;
		}

		protected override void OpenChild()
		{
			WriteChar(' ');
			OpenBlock();
			InitVarsAtIndent();
		}

		protected override void CloseChild()
		{
			CloseBlock();
		}

		protected override void WriteVar(FuNamedValue def)
		{
			if (def is FuField || AddVar(def.Name)) {
				Write((def.Type is FuArrayStorageType array ? IsArrayRef(array) : def.Type is FuStorageType stg ? stg.Class.TypeParameterCount == 0 && !def.IsAssignableStorage() && stg.Class.Id != FuId.StringWriterClass : def is FuVar local && !local.IsAssigned) ? "let " : "var ");
				base.WriteVar(def);
			}
			else {
				WriteName(def);
				WriteVarInit(def);
			}
		}

		static bool NeedsVarBytes(List<FuStatement> statements)
		{
			int count = 0;
			foreach (FuStatement statement in statements) {
				if (statement is FuCallExpr call && call.Method.Symbol!.Id == FuId.UTF8GetBytesCopy) {
					if (++count == 2)
						return true;
				}
			}
			return false;
		}

		protected override void WriteStatements(List<FuStatement> statements)
		{
			this.VarBytesAtIndent[this.Indent] = NeedsVarBytes(statements);
			base.WriteStatements(statements);
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			Write("{ ");
			WriteName(expr.First!);
			Write(" in ");
			expr.Body.Accept(this, FuPriority.Statement);
			Write(" }");
		}

		protected override void WriteAssertCast(FuBinaryExpr expr)
		{
			Write("let ");
			FuVar def = (FuVar) expr.Right!;
			WriteCamelCaseNotKeyword(def.Name);
			Write(" = ");
			expr.Left.Accept(this, FuPriority.Equality);
			Write(" as! ");
			WriteLine(def.Type!.Name);
		}

		protected override void WriteAssert(FuAssert statement)
		{
			Write("assert(");
			WriteExpr(statement.Cond, FuPriority.Argument);
			if (statement.Message != null) {
				Write(", ");
				WriteExpr(statement.Message!, FuPriority.Argument);
			}
			WriteCharLine(')');
		}

		internal override void VisitBreak(FuBreak statement)
		{
			WriteLine("break");
		}

		protected override bool NeedCondXcrement(FuLoop loop) => loop.Cond != null && (!loop.HasBreak || !VisitXcrement(loop.Cond!, true, false));

		protected override string GetIfNot() => "if !";

		protected override void WriteContinueDoWhile(FuExpr cond)
		{
			VisitXcrement(cond, false, true);
			WriteLine("continue");
		}

		internal override void VisitDoWhile(FuDoWhile statement)
		{
			if (VisitXcrement(statement.Cond!, true, false))
				base.VisitDoWhile(statement);
			else {
				Write("repeat");
				OpenChild();
				statement.Body.AcceptStatement(this);
				if (statement.Body.CompletesNormally())
					VisitXcrement(statement.Cond!, false, true);
				CloseChild();
				Write("while ");
				WriteExpr(statement.Cond!, FuPriority.Argument);
				WriteNewLine();
			}
		}

		protected override void WriteElseIf()
		{
			Write("else ");
		}

		protected override void OpenWhile(FuLoop loop)
		{
			if (NeedCondXcrement(loop))
				base.OpenWhile(loop);
			else {
				Write("while true");
				OpenChild();
				VisitXcrement(loop.Cond!, false, true);
				Write("let fuDoLoop = ");
				loop.Cond!.Accept(this, FuPriority.Argument);
				WriteNewLine();
				VisitXcrement(loop.Cond!, true, true);
				Write("if !fuDoLoop");
				OpenChild();
				WriteLine("break");
				CloseChild();
			}
		}

		protected override void WriteForRange(FuVar indVar, FuBinaryExpr cond, long rangeStep)
		{
			if (rangeStep == 1) {
				WriteExpr(indVar.Value!, FuPriority.Shift);
				switch (cond.Op) {
				case FuToken.Less:
					Write("..<");
					cond.Right!.Accept(this, FuPriority.Shift);
					break;
				case FuToken.LessOrEqual:
					Write("...");
					cond.Right!.Accept(this, FuPriority.Shift);
					break;
				default:
					throw new NotImplementedException();
				}
			}
			else {
				Write("stride(from: ");
				WriteExpr(indVar.Value!, FuPriority.Argument);
				switch (cond.Op) {
				case FuToken.Less:
				case FuToken.Greater:
					Write(", to: ");
					WriteExpr(cond.Right!, FuPriority.Argument);
					break;
				case FuToken.LessOrEqual:
				case FuToken.GreaterOrEqual:
					Write(", through: ");
					WriteExpr(cond.Right!, FuPriority.Argument);
					break;
				default:
					throw new NotImplementedException();
				}
				Write(", by: ");
				VisitLiteralLong(rangeStep, FuPriority.Argument);
				WriteChar(')');
			}
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("for ");
			if (statement.Count() == 2) {
				WriteChar('(');
				WriteName(statement.GetVar());
				Write(", ");
				WriteName(statement.GetValueVar());
				WriteChar(')');
			}
			else
				WriteName(statement.GetVar());
			Write(" in ");
			FuClassType klass = (FuClassType) statement.Collection.Type!;
			switch (klass.Class.Id) {
			case FuId.StringClass:
				WritePostfix(statement.Collection, ".unicodeScalars");
				break;
			case FuId.SortedSetClass:
				WritePostfix(statement.Collection, ".sorted()");
				break;
			case FuId.SortedDictionaryClass:
				WritePostfix(statement.Collection, klass.GetKeyType().Nullable ? ".sorted(by: { $0.key! < $1.key! })" : ".sorted(by: { $0.key < $1.key })");
				break;
			default:
				WriteExpr(statement.Collection, FuPriority.Argument);
				break;
			}
			WriteChild(statement.Body);
		}

		internal override void VisitLock(FuLock statement)
		{
			statement.Lock.Accept(this, FuPriority.Primary);
			WriteLine(".lock()");
			Write("do");
			OpenChild();
			Write("defer { ");
			statement.Lock.Accept(this, FuPriority.Primary);
			WriteLine(".unlock() }");
			statement.Body.AcceptStatement(this);
			CloseChild();
		}

		protected override void WriteResultVar()
		{
			Write("let result: ");
			WritePromotedType(this.CurrentMethod!.Type!);
		}

		void WriteSwiftCaseValue(FuSwitch statement, FuExpr value)
		{
			switch (value) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass klass:
				Write("is ");
				Write(klass.Name);
				break;
			case FuVar def:
				Write("let ");
				WriteCamelCaseNotKeyword(def.Name);
				Write(" as ");
				WritePromotedType(def.Type!);
				break;
			case FuBinaryExpr when1 when when1.Op == FuToken.When:
				WriteSwiftCaseValue(statement, when1.Left);
				Write(" where ");
				WriteExpr(when1.Right!, FuPriority.Argument);
				break;
			default:
				WriteCoerced(statement.Value.Type!, value, FuPriority.Argument);
				break;
			}
		}

		void WriteSwiftSwitchCaseBody(FuSwitch statement, List<FuStatement> body)
		{
			this.Indent++;
			VisitXcrement(statement.Value, true, true);
			InitVarsAtIndent();
			WriteSwitchCaseBody(body);
			this.Indent--;
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			VisitXcrement(statement.Value, false, true);
			Write("switch ");
			WriteExpr(statement.Value, FuPriority.Argument);
			WriteLine(" {");
			foreach (FuCase kase in statement.Cases) {
				Write("case ");
				for (int i = 0; i < kase.Values.Count; i++) {
					WriteComma(i);
					WriteSwiftCaseValue(statement, kase.Values[i]);
				}
				WriteCharLine(':');
				WriteSwiftSwitchCaseBody(statement, kase.Body);
			}
			if (statement.DefaultBody.Count > 0) {
				WriteLine("default:");
				WriteSwiftSwitchCaseBody(statement, statement.DefaultBody);
			}
			WriteCharLine('}');
		}

		protected override void WriteException()
		{
			Write("Error");
		}

		internal override void VisitThrow(FuThrow statement)
		{
			if (statement.Message != null)
				VisitXcrement(statement.Message!, false, true);
			Write("throw ");
			if (statement.Class.Name == "Exception") {
				this.ThrowException = true;
				Write("FuError.error(");
				if (statement.Message != null)
					WriteExpr(statement.Message!, FuPriority.Argument);
				else
					Write("\"\"");
			}
			else {
				Write(statement.Class.Name);
				WriteChar('(');
			}
			WriteCharLine(')');
		}

		void WriteReadOnlyParameter(FuVar param)
		{
			Write("fuParam");
			WritePascalCase(param.Name);
		}

		protected override void WriteParameter(FuVar param)
		{
			Write("_ ");
			if (param.IsAssigned)
				WriteReadOnlyParameter(param);
			else
				WriteName(param);
			Write(": ");
			WritePromotedType(param.Type!);
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			WriteDoc(konst.Documentation);
			Write("static let ");
			WriteName(konst);
			Write(" = ");
			Write(konst.Parent!.Name);
			WriteChar('(');
			int i = konst.Value!.IntValue();
			if (i == 0)
				Write("[]");
			else {
				Write("rawValue: ");
				VisitLiteralLong(i, FuPriority.Argument);
			}
			WriteCharLine(')');
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WriteNewLine();
			WriteDoc(enu.Documentation);
			WritePublic(enu);
			if (enu is FuEnumFlags) {
				Write("struct ");
				Write(enu.Name);
				WriteLine(": OptionSet");
				OpenBlock();
				WriteLine("let rawValue: Int");
				enu.AcceptValues(this);
			}
			else {
				Write("enum ");
				Write(enu.Name);
				if (enu.HasExplicitValue)
					Write(": Int");
				WriteNewLine();
				OpenBlock();
				Dictionary<int, FuConst> valueToConst = new Dictionary<int, FuConst>();
				for (FuSymbol? symbol = enu.First; symbol != null; symbol = symbol!.Next) {
					if (symbol is FuConst konst) {
						WriteDoc(konst.Documentation);
						int i = konst.Value!.IntValue();
						if (valueToConst.ContainsKey(i)) {
							Write("static let ");
							WriteName(konst);
							Write(" = ");
							WriteName(valueToConst[i]);
						}
						else {
							Write("case ");
							WriteName(konst);
							if (!(konst.Value is FuImplicitEnumValue)) {
								Write(" = ");
								VisitLiteralLong(i, FuPriority.Argument);
							}
							valueToConst[i] = konst;
						}
						WriteNewLine();
					}
				}
			}
			CloseBlock();
		}

		void WriteVisibility(FuVisibility visibility)
		{
			switch (visibility) {
			case FuVisibility.Private:
				Write("private ");
				break;
			case FuVisibility.Internal:
				Write("fileprivate ");
				break;
			case FuVisibility.Protected:
			case FuVisibility.Public:
				Write("public ");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteConst(FuConst konst)
		{
			WriteNewLine();
			WriteDoc(konst.Documentation);
			WriteVisibility(konst.Visibility);
			Write("static let ");
			WriteName(konst);
			Write(" = ");
			if (konst.Type!.Id == FuId.IntType || konst.Type is FuEnum || konst.Type!.Id == FuId.StringPtrType)
				konst.Value!.Accept(this, FuPriority.Argument);
			else {
				WriteType(konst.Type!);
				WriteChar('(');
				konst.Value!.Accept(this, FuPriority.Argument);
				WriteChar(')');
			}
			WriteNewLine();
		}

		protected override void WriteField(FuField field)
		{
			WriteNewLine();
			WriteDoc(field.Documentation);
			WriteVisibility(field.Visibility);
			if (field.Type is FuClassType klass && klass.Class.Id != FuId.StringClass && !(klass is FuOwningType))
				Write("unowned ");
			WriteVar(field);
			if (field.Value == null && !field.Type!.Nullable) {
				switch (field.Type) {
				case FuNumericType:
				case FuEnum:
				case FuStringType:
					Write(" = ");
					WriteDefaultValue(field.Type!);
					break;
				case FuClassType:
					if (!field.Type!.IsFinal())
						WriteChar('!');
					break;
				default:
					break;
				}
			}
			else if (field.IsAssignableStorage())
				WriteChar('!');
			WriteNewLine();
		}

		protected override void WriteParameterDoc(FuVar param, bool first)
		{
			Write("/// - Parameter ");
			WriteName(param);
			Write(": ");
			WriteDocPara(param.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected override void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
			Write("/// - Throws: `");
			WriteExceptionClass(decl.Symbol!);
			Write("` ");
			WriteDocPara(decl.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected override void WriteMethod(FuMethod method)
		{
			WriteNewLine();
			WriteDoc(method.Documentation);
			WriteParametersAndThrowsDoc(method);
			switch (method.CallType) {
			case FuCallType.Static:
				WriteVisibility(method.Visibility);
				Write("static ");
				break;
			case FuCallType.Normal:
				WriteVisibility(method.Visibility);
				break;
			case FuCallType.Abstract:
			case FuCallType.Virtual:
				Write(method.Visibility == FuVisibility.Internal ? "fileprivate " : "open ");
				break;
			case FuCallType.Override:
				Write(method.Visibility == FuVisibility.Internal ? "fileprivate " : "open ");
				Write("override ");
				break;
			case FuCallType.Sealed:
				WriteVisibility(method.Visibility);
				Write("final override ");
				break;
			}
			if (method.Id == FuId.ClassToString)
				Write("var description: String");
			else {
				Write("func ");
				WriteName(method);
				WriteParameters(method, method.Id != FuId.Main);
				if (method.Throws.Count > 0)
					Write(" throws");
				if (method.Type!.Id != FuId.VoidType) {
					Write(" -> ");
					WritePromotedType(method.Type!);
				}
			}
			WriteNewLine();
			OpenBlock();
			if (method.CallType == FuCallType.Abstract)
				WriteLine("preconditionFailure(\"Abstract method called\")");
			else {
				for (FuVar? param = method.FirstParameter(); param != null; param = param!.NextVar()) {
					if (param!.IsAssigned) {
						Write("var ");
						WriteTypeAndName(param!);
						Write(" = ");
						WriteReadOnlyParameter(param!);
						WriteNewLine();
					}
				}
				InitVarsAtIndent();
				this.CurrentMethod = method;
				method.Body!.AcceptStatement(this);
				this.CurrentMethod = null;
			}
			CloseBlock();
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			WriteNewLine();
			WriteDoc(klass.Documentation);
			WritePublic(klass);
			if (klass.CallType == FuCallType.Sealed)
				Write("final ");
			StartClass(klass, "", ": ");
			if (klass.AddsToString()) {
				WriteChar(klass.HasBaseClass() ? ',' : ':');
				Write(" CustomStringConvertible");
			}
			WriteNewLine();
			OpenBlock();
			if (NeedsConstructor(klass)) {
				if (klass.Constructor != null) {
					WriteDoc(klass.Constructor!.Documentation);
					WriteVisibility(klass.Constructor!.Visibility);
				}
				else
					Write("fileprivate ");
				if (klass.HasBaseClass())
					Write("override ");
				WriteLine("init()");
				OpenBlock();
				InitVarsAtIndent();
				WriteConstructorBody(klass);
				CloseBlock();
			}
			WriteMembers(klass, true);
			CloseBlock();
		}

		void WriteLibrary()
		{
			if (this.ThrowException) {
				WriteNewLine();
				WriteLine("public enum FuError: Error");
				OpenBlock();
				WriteLine("case error(String)");
				CloseBlock();
			}
			if (this.ArrayRef) {
				WriteNewLine();
				WriteLine("public class ArrayRef<T>: Sequence");
				OpenBlock();
				WriteLine("var array: [T]");
				WriteNewLine();
				WriteLine("init(_ array: [T])");
				OpenBlock();
				WriteLine("self.array = array");
				CloseBlock();
				WriteNewLine();
				WriteLine("init(repeating: T, count: Int)");
				OpenBlock();
				WriteLine("self.array = [T](repeating: repeating, count: count)");
				CloseBlock();
				WriteNewLine();
				WriteLine("init(factory: () -> T, count: Int)");
				OpenBlock();
				WriteLine("self.array = (1...count).map({_ in factory() })");
				CloseBlock();
				WriteNewLine();
				WriteLine("subscript(index: Int) -> T");
				OpenBlock();
				WriteLine("get");
				OpenBlock();
				WriteLine("return array[index]");
				CloseBlock();
				WriteLine("set(value)");
				OpenBlock();
				WriteLine("array[index] = value");
				CloseBlock();
				CloseBlock();
				WriteLine("subscript(bounds: Range<Int>) -> ArraySlice<T>");
				OpenBlock();
				WriteLine("get");
				OpenBlock();
				WriteLine("return array[bounds]");
				CloseBlock();
				WriteLine("set(value)");
				OpenBlock();
				WriteLine("array[bounds] = value");
				CloseBlock();
				CloseBlock();
				WriteNewLine();
				WriteLine("func fill(_ value: T)");
				OpenBlock();
				WriteLine("array = [T](repeating: value, count: array.count)");
				CloseBlock();
				WriteNewLine();
				WriteLine("func fill(_ value: T, _ startIndex: Int, _ count: Int)");
				OpenBlock();
				WriteLine("array[startIndex ..< startIndex + count] = ArraySlice(repeating: value, count: count)");
				CloseBlock();
				WriteNewLine();
				WriteLine("public func makeIterator() -> IndexingIterator<Array<T>>");
				OpenBlock();
				WriteLine("return array.makeIterator()");
				CloseBlock();
				CloseBlock();
			}
			if (this.StringCharAt) {
				WriteNewLine();
				WriteLine("fileprivate func fuStringCharAt(_ s: String, _ offset: Int) -> Int");
				OpenBlock();
				WriteLine("return Int(s.unicodeScalars[s.index(s.startIndex, offsetBy: offset)].value)");
				CloseBlock();
			}
			if (this.StringIndexOf) {
				WriteNewLine();
				WriteLine("fileprivate func fuStringIndexOf<S1: StringProtocol, S2: StringProtocol>(_ haystack: S1, _ needle: S2, _ startIndex: Int = 0, _ options: String.CompareOptions = .literal) -> Int");
				OpenBlock();
				WriteLine("if needle.isEmpty { return startIndex }");
				WriteLine("let range = haystack.index(haystack.startIndex, offsetBy: startIndex)..<haystack.endIndex");
				WriteLine("guard let index = haystack.range(of: needle, options: options, range: range) else { return -1 }");
				WriteLine("return haystack.distance(from: haystack.startIndex, to: index.lowerBound)");
				CloseBlock();
			}
			if (this.StringPad) {
				WriteNewLine();
				WriteLine("fileprivate func fuStringPad(_ s: String, _ width: Int) -> String");
				OpenBlock();
				WriteLine("return s.count >= abs(width) ? s");
				WriteLine("\t: width < 0 ? s.padding(toLength: -width, withPad: \" \", startingAt: 0)");
				WriteLine("\t: String(repeating: \" \", count: width - s.count) + s");
				CloseBlock();
			}
			if (this.StringSubstring) {
				WriteNewLine();
				WriteLine("fileprivate func fuStringSubstring(_ s: String, _ offset: Int) -> Substring");
				OpenBlock();
				WriteLine("return s[s.index(s.startIndex, offsetBy: offset)...]");
				CloseBlock();
			}
		}

		void WriteResources(SortedDictionary<string, List<byte>> resources)
		{
			if (resources.Count == 0)
				return;
			this.ArrayRef = true;
			WriteNewLine();
			WriteLine("fileprivate final class FuResource");
			OpenBlock();
			foreach ((string name, List<byte> content) in resources) {
				Write("static let ");
				WriteResourceName(name);
				WriteLine(" = ArrayRef<UInt8>([");
				WriteChar('\t');
				WriteBytes(content);
				WriteLine(" ])");
			}
			CloseBlock();
		}

		void WriteMain(FuMethod main)
		{
			WriteNewLine();
			if (main.Throws.Count > 0)
				Write("try ");
			if (main.Type!.Id == FuId.IntType)
				Write("exit(Int32(");
			Write(main.Parent!.Name);
			Write(".main(");
			if (main.Parameters.Count() == 1)
				Write("Array(CommandLine.arguments[1...])");
			if (main.Type!.Id == FuId.IntType)
				Write("))");
			WriteCharLine(')');
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.System = program.System;
			this.ThrowException = false;
			this.ArrayRef = false;
			this.StringCharAt = false;
			this.StringIndexOf = false;
			this.StringPad = false;
			this.StringSubstring = false;
			OpenStringWriter();
			WriteTypes(program);
			CreateFile(null, outputFile);
			WriteTopLevelNatives(program);
			if (program.Main != null && program.Main!.Type!.Id == FuId.IntType)
				Include("Foundation");
			WriteIncludes("import ", "");
			CloseStringWriter();
			WriteLibrary();
			WriteResources(program.Resources);
			if (program.Main != null)
				WriteMain(program.Main!);
			CloseFile();
		}
	}

	public class GenPy : GenPySwift
	{

		bool ChildPass;

		bool TimeNs;

		bool SwitchBreak;

		protected override string GetTargetName() => "Python";

		protected override void WriteBanner()
		{
			WriteLine("# Generated automatically with \"fut\". Do not edit.");
		}

		protected override void StartDocLine()
		{
		}

		protected override void WriteDocCode(string s)
		{
			switch (s) {
			case "true":
				Write("True");
				break;
			case "false":
				Write("False");
				break;
			case "null":
				Write("None");
				break;
			default:
				Write(s);
				break;
			}
		}

		protected override string GetDocBullet() => " * ";

		void StartDoc(FuCodeDoc doc)
		{
			Write("\"\"\"");
			WriteDocPara(doc.Summary, false);
			if (doc.Details.Count > 0) {
				WriteNewLine();
				foreach (FuDocBlock block in doc.Details) {
					WriteNewLine();
					WriteDocBlock(block, false);
				}
			}
		}

		protected override void WriteDoc(FuCodeDoc? doc)
		{
			if (doc != null) {
				StartDoc(doc!);
				WriteLine("\"\"\"");
			}
		}

		protected override void WriteParameterDoc(FuVar param, bool first)
		{
			if (first) {
				WriteNewLine();
				WriteNewLine();
			}
			Write(":param ");
			WriteName(param);
			Write(": ");
			WriteDocPara(param.Documentation!.Summary, false);
			WriteNewLine();
		}

		protected override void WriteThrowsDoc(FuThrowsDeclaration decl)
		{
			Write(":raises ");
			WriteExceptionClass(decl.Symbol!);
			Write(": ");
			WriteDocPara(decl.Documentation!.Summary, false);
			WriteNewLine();
		}

		void WritePyDoc(FuMethod method)
		{
			if (method.Documentation == null)
				return;
			StartDoc(method.Documentation!);
			WriteParametersAndThrowsDoc(method);
			WriteLine("\"\"\"");
		}

		internal override void VisitLiteralNull()
		{
			Write("None");
		}

		internal override void VisitLiteralFalse()
		{
			Write("False");
		}

		internal override void VisitLiteralTrue()
		{
			Write("True");
		}

		void WriteNameNotKeyword(string name)
		{
			switch (name) {
			case "this":
				Write("self");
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
				WriteCamelCase(name);
				WriteChar('_');
				break;
			default:
				WriteLowercaseWithUnderscores(name);
				break;
			}
		}

		protected override void WriteName(FuSymbol symbol)
		{
			switch (symbol) {
			case FuContainerType container:
				if (!container.IsPublic)
					WriteChar('_');
				Write(symbol.Name);
				break;
			case FuConst konst:
				if (konst.Visibility != FuVisibility.Public)
					WriteChar('_');
				WriteUppercaseConstName(konst);
				break;
			case FuVar:
				WriteNameNotKeyword(symbol.Name);
				break;
			case FuMember member:
				if (member.Id == FuId.ClassToString)
					Write("__str__");
				else if (member.Visibility == FuVisibility.Public)
					WriteNameNotKeyword(symbol.Name);
				else {
					WriteChar('_');
					WriteLowercaseWithUnderscores(symbol.Name);
				}
				break;
			default:
				throw new NotImplementedException();
			}
		}

		void WritePyClassAnnotation(FuContainerType type)
		{
			if (this.WrittenTypes.Contains(type))
				WriteName(type);
			else {
				WriteChar('"');
				WriteName(type);
				WriteChar('"');
			}
		}

		void WriteCollectionTypeAnnotation(string name, FuClassType klass)
		{
			Write(name);
			WriteChar('[');
			WriteTypeAnnotation(klass.GetElementType(), klass.Class.Id == FuId.ArrayStorageClass);
			if (klass.Class.TypeParameterCount == 2) {
				Write(", ");
				WriteTypeAnnotation(klass.GetValueType());
			}
			WriteChar(']');
		}

		void WriteTypeAnnotation(FuType type, bool nullable = false)
		{
			switch (type) {
			case FuIntegerType:
				Write("int");
				break;
			case FuFloatingType:
				Write("float");
				break;
			case FuEnum enu:
				if (enu.Id == FuId.BoolType)
					Write("bool");
				else
					WritePyClassAnnotation(enu);
				break;
			case FuClassType klass:
				nullable = nullable ? !(klass is FuStorageType) : klass.Nullable;
				switch (klass.Class.Id) {
				case FuId.None:
				case FuId.ExceptionClass:
					if (nullable && !this.WrittenTypes.Contains(klass.Class)) {
						WriteChar('"');
						WriteName(klass.Class);
						Write(" | None\"");
						return;
					}
					WritePyClassAnnotation(klass.Class);
					break;
				case FuId.StringClass:
					Write("str");
					nullable = klass.Nullable;
					break;
				case FuId.ArrayPtrClass:
				case FuId.ArrayStorageClass:
				case FuId.ListClass:
				case FuId.StackClass:
					if (!(klass.GetElementType() is FuNumericType number))
						WriteCollectionTypeAnnotation("list", klass);
					else if (number.Id == FuId.ByteRange) {
						Write("bytearray");
						if (klass.Class.Id == FuId.ArrayPtrClass && !(klass is FuReadWriteClassType))
							Write(" | bytes");
					}
					else {
						Include("array");
						Write("array.array");
					}
					break;
				case FuId.QueueClass:
					Include("collections");
					WriteCollectionTypeAnnotation("collections.deque", klass);
					break;
				case FuId.PriorityQueueClass:
					Write("list[tuple[");
					WriteTypeAnnotation(klass.TypeArg1!);
					Write(", ");
					WriteTypeAnnotation(klass.TypeArg0!);
					Write("]]");
					break;
				case FuId.HashSetClass:
				case FuId.SortedSetClass:
					WriteCollectionTypeAnnotation("set", klass);
					break;
				case FuId.DictionaryClass:
				case FuId.SortedDictionaryClass:
				case FuId.OrderedDictionaryClass:
					WriteCollectionTypeAnnotation("dict", klass);
					break;
				case FuId.TextWriterClass:
					Include("io");
					Write("io.TextIOBase");
					break;
				case FuId.StringWriterClass:
					Include("io");
					Write("io.StringIO");
					break;
				case FuId.RegexClass:
					Include("re");
					Write("re.Pattern");
					break;
				case FuId.MatchClass:
					Include("re");
					Write("re.Match");
					break;
				case FuId.JsonElementClass:
					Write("dict | list | str | float | bool | None");
					break;
				case FuId.LockClass:
					Include("threading");
					Write("threading.RLock");
					break;
				default:
					throw new NotImplementedException();
				}
				if (nullable)
					Write(" | None");
				break;
			default:
				throw new NotImplementedException();
			}
		}

		protected override void WriteTypeAndName(FuNamedValue value)
		{
			WriteName(value);
			Write(": ");
			WriteTypeAnnotation(value.Type!);
		}

		protected override void WriteLocalName(FuSymbol symbol, FuPriority parent)
		{
			if (symbol.Parent is FuForeach forEach && forEach.Collection.Type is FuStringType) {
				Write("ord(");
				WriteNameNotKeyword(symbol.Name);
				WriteChar(')');
			}
			else
				base.WriteLocalName(symbol, parent);
		}

		static int GetArrayCode(FuType type)
		{
			switch (type.Id) {
			case FuId.SByteRange:
				return 'b';
			case FuId.ByteRange:
				return 'B';
			case FuId.ShortRange:
				return 'h';
			case FuId.UShortRange:
				return 'H';
			case FuId.IntType:
				return 'i';
			case FuId.NIntType:
			case FuId.LongType:
				return 'q';
			case FuId.FloatType:
				return 'f';
			case FuId.DoubleType:
				return 'd';
			default:
				throw new NotImplementedException();
			}
		}

		internal override void VisitAggregateInitializer(FuAggregateInitializer expr)
		{
			FuArrayStorageType array = (FuArrayStorageType) expr.Type!;
			if (array.GetElementType() is FuNumericType number) {
				int c = GetArrayCode(number);
				if (c == 'B')
					Write("bytes(");
				else {
					Include("array");
					Write("array.array(\"");
					WriteChar(c);
					Write("\", ");
				}
				base.VisitAggregateInitializer(expr);
				WriteChar(')');
			}
			else
				base.VisitAggregateInitializer(expr);
		}

		internal override void VisitInterpolatedString(FuInterpolatedString expr, FuPriority parent)
		{
			Write("f\"");
			foreach (FuInterpolatedPart part in expr.Parts) {
				WriteDoublingBraces(part.Prefix);
				WriteChar('{');
				part.Argument.Accept(this, FuPriority.Argument);
				WritePyFormat(part);
			}
			WriteDoublingBraces(expr.Suffix);
			WriteChar('"');
		}

		internal override void VisitPrefixExpr(FuPrefixExpr expr, FuPriority parent)
		{
			if (expr.Op == FuToken.ExclamationMark) {
				if (parent > FuPriority.CondAnd)
					WriteChar('(');
				Write("not ");
				expr.Inner!.Accept(this, FuPriority.Or);
				if (parent > FuPriority.CondAnd)
					WriteChar(')');
			}
			else
				base.VisitPrefixExpr(expr, parent);
		}

		protected override string GetReferenceEqOp(bool not) => not ? " is not " : " is ";

		protected override void WriteCharAt(FuBinaryExpr expr)
		{
			Write("ord(");
			WriteIndexingExpr(expr, FuPriority.Argument);
			WriteChar(')');
		}

		protected override void WriteStringLength(FuExpr expr)
		{
			WriteCall("len", expr);
		}

		protected override void WriteArrayLength(FuExpr expr, FuPriority parent)
		{
			WriteCall("len", expr);
		}

		internal override void VisitSymbolReference(FuSymbolReference expr, FuPriority parent)
		{
			switch (expr.Symbol!.Id) {
			case FuId.ConsoleError:
				Include("sys");
				Write("sys.stderr");
				break;
			case FuId.ConsoleOut:
				Include("sys");
				Write("sys.stdout");
				break;
			case FuId.ListCount:
			case FuId.QueueCount:
			case FuId.StackCount:
			case FuId.PriorityQueueCount:
			case FuId.HashSetCount:
			case FuId.SortedSetCount:
			case FuId.DictionaryCount:
			case FuId.SortedDictionaryCount:
			case FuId.OrderedDictionaryCount:
				WriteStringLength(expr.Left!);
				break;
			case FuId.MathNaN:
				Include("math");
				Write("math.nan");
				break;
			case FuId.MathNegativeInfinity:
				Include("math");
				Write("-math.inf");
				break;
			case FuId.MathPositiveInfinity:
				Include("math");
				Write("math.inf");
				break;
			default:
				if (!WriteJavaMatchProperty(expr, parent))
					base.VisitSymbolReference(expr, parent);
				break;
			}
		}

		internal override void VisitBinaryExpr(FuBinaryExpr expr, FuPriority parent)
		{
			switch (expr.Op) {
			case FuToken.Slash:
				if (expr.Type is FuIntegerType) {
					bool floorDiv;
					if (expr.Left is FuRangeType leftRange && leftRange.Min >= 0 && expr.Right is FuRangeType rightRange && rightRange.Min >= 0) {
						if (parent > FuPriority.Or)
							WriteChar('(');
						floorDiv = true;
					}
					else {
						Write("int(");
						floorDiv = false;
					}
					expr.Left.Accept(this, FuPriority.Mul);
					Write(floorDiv ? " // " : " / ");
					expr.Right!.Accept(this, FuPriority.Primary);
					if (!floorDiv || parent > FuPriority.Or)
						WriteChar(')');
				}
				else
					base.VisitBinaryExpr(expr, parent);
				break;
			case FuToken.CondAnd:
				WriteBinaryExpr(expr, parent > FuPriority.CondAnd || parent == FuPriority.CondOr, FuPriority.CondAnd, " and ", FuPriority.CondAnd);
				break;
			case FuToken.CondOr:
				WriteBinaryExpr2(expr, parent, FuPriority.CondOr, " or ");
				break;
			case FuToken.Assign:
				if (this.AtLineStart) {
					for (FuExpr right = expr.Right!; right is FuBinaryExpr rightBinary && rightBinary.HasSideEffect(); right = rightBinary.Right!) {
						if (rightBinary.Op != FuToken.Assign) {
							VisitBinaryExpr(rightBinary, FuPriority.Statement);
							WriteNewLine();
							break;
						}
					}
				}
				expr.Left.Accept(this, FuPriority.Assign);
				Write(" = ");
				{
					(expr.Right is FuBinaryExpr rightBinary && rightBinary.HasSideEffect() && rightBinary.Op != FuToken.Assign ? rightBinary.Left : expr.Right)!.Accept(this, FuPriority.Assign);
				}
				break;
			case FuToken.AddAssign:
			case FuToken.SubAssign:
			case FuToken.MulAssign:
			case FuToken.DivAssign:
			case FuToken.ModAssign:
			case FuToken.AndAssign:
			case FuToken.OrAssign:
			case FuToken.XorAssign:
			case FuToken.ShiftLeftAssign:
			case FuToken.ShiftRightAssign:
				{
					FuExpr right = expr.Right!;
					if (right is FuBinaryExpr rightBinary && rightBinary.HasSideEffect()) {
						VisitBinaryExpr(rightBinary, FuPriority.Statement);
						WriteNewLine();
						right = rightBinary.Left;
					}
					expr.Left.Accept(this, FuPriority.Assign);
					WriteChar(' ');
					if (expr.Op == FuToken.DivAssign && expr.Type is FuIntegerType)
						WriteChar('/');
					Write(expr.GetOpString());
					WriteChar(' ');
					right.Accept(this, FuPriority.Argument);
				}
				break;
			case FuToken.Is:
				Write("isinstance(");
				FuSymbol klass;
				switch (expr.Right) {
				case FuSymbolReference symbol:
					klass = symbol.Symbol!;
					break;
				case FuVar def:
					WriteName(def);
					Write(" := ");
					klass = def.Type!.AsClassType().Class;
					break;
				default:
					throw new NotImplementedException();
				}
				expr.Left.Accept(this, FuPriority.Argument);
				Write(", ");
				WriteName(klass);
				WriteChar(')');
				break;
			default:
				base.VisitBinaryExpr(expr, parent);
				break;
			}
		}

		protected override void WriteCoercedSelect(FuType type, FuSelectExpr expr, FuPriority parent)
		{
			if (parent > FuPriority.Select)
				WriteChar('(');
			WriteCoerced(type, expr.OnTrue, FuPriority.Select);
			Write(" if ");
			expr.Cond.Accept(this, FuPriority.SelectCond);
			Write(" else ");
			WriteCoerced(type, expr.OnFalse, FuPriority.Select);
			if (parent > FuPriority.Select)
				WriteChar(')');
		}

		void WriteDefaultValue(FuType type)
		{
			if (type is FuNumericType)
				WriteChar('0');
			else if (type is FuEnum enu) {
				if (type.Id == FuId.BoolType)
					VisitLiteralFalse();
				else {
					WriteName(enu);
					WriteChar('.');
					WriteUppercaseWithUnderscores(enu.GetFirstValue().Name);
				}
			}
			else if ((type.Id == FuId.StringPtrType && !type.Nullable) || type.Id == FuId.StringStorageType)
				Write("\"\"");
			else
				Write("None");
		}

		void WritePyNewArray(FuType elementType, FuExpr? value, FuExpr lengthExpr)
		{
			switch (elementType) {
			case FuStorageType:
				Write("[ ");
				WriteNewStorage(elementType);
				Write(" for _ in range(");
				lengthExpr.Accept(this, FuPriority.Argument);
				Write(") ]");
				break;
			case FuNumericType:
				int c = GetArrayCode(elementType);
				if (c == 'B' && (value == null || value!.IsLiteralZero()))
					WriteCall("bytearray", lengthExpr);
				else {
					Include("array");
					Write("array.array(\"");
					WriteChar(c);
					Write("\", [ ");
					if (value == null)
						WriteChar('0');
					else
						value!.Accept(this, FuPriority.Argument);
					Write(" ]) * ");
					lengthExpr.Accept(this, FuPriority.Mul);
				}
				break;
			default:
				Write("[ ");
				if (value == null)
					WriteDefaultValue(elementType);
				else
					value!.Accept(this, FuPriority.Argument);
				Write(" ] * ");
				lengthExpr.Accept(this, FuPriority.Mul);
				break;
			}
		}

		protected override void WriteNewArray(FuType elementType, FuExpr lengthExpr, FuPriority parent)
		{
			WritePyNewArray(elementType, null, lengthExpr);
		}

		protected override void WriteArrayStorageInit(FuArrayStorageType array, FuExpr? value)
		{
			Write(" = ");
			WritePyNewArray(array.GetElementType(), null, array.LengthExpr);
		}

		protected override void WriteNew(FuReadWriteClassType klass, FuPriority parent)
		{
			switch (klass.Class.Id) {
			case FuId.ListClass:
			case FuId.StackClass:
				if (klass.GetElementType() is FuNumericType number) {
					int c = GetArrayCode(number);
					if (c == 'B')
						Write("bytearray()");
					else {
						Include("array");
						Write("array.array(\"");
						WriteChar(c);
						Write("\")");
					}
				}
				else
					Write("[]");
				break;
			case FuId.QueueClass:
				Include("collections");
				Write("collections.deque()");
				break;
			case FuId.PriorityQueueClass:
				Write("[]");
				break;
			case FuId.HashSetClass:
			case FuId.SortedSetClass:
				Write("set()");
				break;
			case FuId.DictionaryClass:
			case FuId.SortedDictionaryClass:
			case FuId.OrderedDictionaryClass:
				Write("{}");
				break;
			case FuId.StringWriterClass:
				Include("io");
				Write("io.StringIO()");
				break;
			case FuId.LockClass:
				Include("threading");
				Write("threading.RLock()");
				break;
			default:
				WriteName(klass.Class);
				Write("()");
				break;
			}
		}

		void WriteSlice(FuExpr startIndex, FuExpr? length)
		{
			WriteChar('[');
			startIndex.Accept(this, FuPriority.Argument);
			WriteChar(':');
			if (length != null)
				WriteAdd(startIndex, length!);
			WriteChar(']');
		}

		void WriteAssignSorted(FuExpr obj, string byteArray)
		{
			Write(" = ");
			int c = GetArrayCode(obj.Type!.AsClassType().GetElementType());
			if (c == 'B') {
				Write(byteArray);
				WriteChar('(');
			}
			else {
				Include("array");
				Write("array.array(\"");
				WriteChar(c);
				Write("\", ");
			}
			Write("sorted(");
		}

		void WriteAllAny(string function, FuExpr obj, List<FuExpr> args)
		{
			Write(function);
			WriteChar('(');
			FuLambdaExpr lambda = (FuLambdaExpr) args[0];
			lambda.Body.Accept(this, FuPriority.Argument);
			Write(" for ");
			WriteName(lambda.First!);
			Write(" in ");
			obj.Accept(this, FuPriority.Argument);
			WriteChar(')');
		}

		void WriteBitConverterIntFloat(int from, int to, FuExpr arg)
		{
			Include("struct");
			Write("struct.unpack(\"");
			WriteChar(to);
			Write("\", struct.pack(\"");
			WriteChar(from);
			Write("\", ");
			arg.Accept(this, FuPriority.Argument);
			Write("))[0]");
		}

		void WritePyRegexOptions(List<FuExpr> args)
		{
			Include("re");
			WriteRegexOptions(args, ", ", " | ", "", "re.I", "re.M", "re.S");
		}

		void WriteRegexSearch(List<FuExpr> args)
		{
			Write("re.search(");
			args[1].Accept(this, FuPriority.Argument);
			Write(", ");
			args[0].Accept(this, FuPriority.Argument);
			WritePyRegexOptions(args);
			WriteChar(')');
		}

		void WriteJsonElementIs(FuExpr obj, string name)
		{
			Write("isinstance(");
			obj.Accept(this, FuPriority.Argument);
			Write(", ");
			Write(name);
			WriteChar(')');
		}

		protected override void WriteCallExpr(FuType type, FuExpr? obj, FuMethod method, List<FuExpr> args, FuPriority parent)
		{
			switch (method.Id) {
			case FuId.None:
			case FuId.ClassToString:
			case FuId.StringReplace:
			case FuId.QueueClear:
			case FuId.StackPop:
			case FuId.HashSetAdd:
			case FuId.HashSetClear:
			case FuId.HashSetRemove:
			case FuId.SortedSetAdd:
			case FuId.SortedSetClear:
			case FuId.SortedSetRemove:
			case FuId.DictionaryClear:
			case FuId.SortedDictionaryClear:
			case FuId.OrderedDictionaryClear:
			case FuId.TextWriterFlush:
				if (obj == null)
					WriteLocalName(method, FuPriority.Primary);
				else if (IsReferenceTo(obj!, FuId.BasePtr)) {
					WriteName(method.Parent!);
					WriteChar('.');
					WriteName(method);
					Write("(self");
					if (args.Count > 0) {
						Write(", ");
						WriteCoercedArgs(method, args);
					}
					WriteChar(')');
					break;
				}
				else {
					obj!.Accept(this, FuPriority.Primary);
					WriteChar('.');
					WriteName(method);
				}
				WriteCoercedArgsInParentheses(method, args);
				break;
			case FuId.EnumFromInt:
				WriteName(type);
				WriteInParentheses(args);
				break;
			case FuId.EnumToInt:
				WritePostfix(obj!, ".value");
				break;
			case FuId.EnumHasFlag:
			case FuId.StringContains:
			case FuId.ArrayContains:
			case FuId.ListContains:
			case FuId.HashSetContains:
			case FuId.SortedSetContains:
			case FuId.DictionaryContainsKey:
			case FuId.SortedDictionaryContainsKey:
			case FuId.OrderedDictionaryContainsKey:
				WriteContains(obj!, args[0], parent);
				break;
			case FuId.StringEndsWith:
				WriteMethodCall(obj!, "endswith", args[0]);
				break;
			case FuId.StringIndexOf:
				WriteMethodCall(obj!, "find", args[0], args.Count == 2 ? args[1] : null);
				break;
			case FuId.StringLastIndexOf:
				WriteMethodCall(obj!, "rfind", args[0]);
				break;
			case FuId.StringStartsWith:
				WriteMethodCall(obj!, "startswith", args[0]);
				break;
			case FuId.StringSubstring:
				obj!.Accept(this, FuPriority.Primary);
				WriteSlice(args[0], args.Count == 2 ? args[1] : null);
				break;
			case FuId.StringToLower:
				WritePostfix(obj!, ".lower()");
				break;
			case FuId.StringToUpper:
				WritePostfix(obj!, ".upper()");
				break;
			case FuId.ArrayBinarySearchAll:
				Include("bisect");
				WriteCall("bisect.bisect_left", obj!, args[0]);
				break;
			case FuId.ArrayBinarySearchPart:
				Include("bisect");
				Write("bisect.bisect_left(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write(", ");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ArrayCopyTo:
			case FuId.ListCopyTo:
				args[1].Accept(this, FuPriority.Primary);
				WriteSlice(args[2], args[3]);
				Write(" = ");
				obj!.Accept(this, FuPriority.Primary);
				WriteSlice(args[0], args[3]);
				break;
			case FuId.ArrayFillAll:
			case FuId.ArrayFillPart:
				obj!.Accept(this, FuPriority.Primary);
				if (args.Count == 1) {
					Write("[:] = ");
					FuArrayStorageType array = (FuArrayStorageType) obj!.Type!;
					WritePyNewArray(array.GetElementType(), args[0], array.LengthExpr);
				}
				else {
					WriteSlice(args[1], args[2]);
					Write(" = ");
					WritePyNewArray(obj!.Type!.AsClassType().GetElementType(), args[0], args[2]);
				}
				break;
			case FuId.ArraySortAll:
			case FuId.ListSortAll:
				obj!.Accept(this, FuPriority.Assign);
				WriteAssignSorted(obj!, "bytearray");
				obj!.Accept(this, FuPriority.Argument);
				Write("))");
				break;
			case FuId.ArraySortPart:
			case FuId.ListSortPart:
				obj!.Accept(this, FuPriority.Primary);
				WriteSlice(args[0], args[1]);
				WriteAssignSorted(obj!, "bytes");
				obj!.Accept(this, FuPriority.Primary);
				WriteSlice(args[0], args[1]);
				Write("))");
				break;
			case FuId.ListAdd:
				WriteListAdd(obj!, "append", args);
				break;
			case FuId.ListAddRange:
				if (obj is FuSymbolReference) {
					obj!.Accept(this, FuPriority.Assign);
					Write(" += ");
					args[0].Accept(this, FuPriority.Argument);
				}
				else
					WriteMethodCall(obj!, "extend", args[0]);
				break;
			case FuId.ListAll:
				WriteAllAny("all", obj!, args);
				break;
			case FuId.ListAny:
				WriteAllAny("any", obj!, args);
				break;
			case FuId.ListClear:
			case FuId.StackClear:
				if (obj!.Type!.AsClassType().GetElementType() is FuNumericType number && GetArrayCode(number) != 'B') {
					Write("del ");
					WritePostfix(obj!, "[:]");
				}
				else
					WritePostfix(obj!, ".clear()");
				break;
			case FuId.ListIndexOf:
				if (parent > FuPriority.Select)
					WriteChar('(');
				WriteMethodCall(obj!, "index", args[0]);
				Write(" if ");
				WriteContains(obj!, args[0], FuPriority.Argument);
				Write(" else -1");
				if (parent > FuPriority.Select)
					WriteChar(')');
				break;
			case FuId.ListInsert:
				WriteListInsert(obj!, "insert", args);
				break;
			case FuId.ListLast:
			case FuId.StackPeek:
				WritePostfix(obj!, "[-1]");
				break;
			case FuId.ListRemoveAt:
				Write("del ");
				WriteIndexing(obj!, args[0]);
				break;
			case FuId.DictionaryRemove:
			case FuId.SortedDictionaryRemove:
			case FuId.OrderedDictionaryRemove:
				WritePostfix(obj!, ".pop(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", None)");
				break;
			case FuId.ListRemoveRange:
				Write("del ");
				obj!.Accept(this, FuPriority.Primary);
				WriteSlice(args[0], args[1]);
				break;
			case FuId.QueueDequeue:
				WritePostfix(obj!, ".popleft()");
				break;
			case FuId.QueueEnqueue:
			case FuId.StackPush:
				WriteListAppend(obj!, args);
				break;
			case FuId.QueuePeek:
				WritePostfix(obj!, "[0]");
				break;
			case FuId.PriorityQueueClear:
				WritePostfix(obj!, ".clear()");
				break;
			case FuId.PriorityQueueDequeue:
				Include("heapq");
				Write("heapq.heappop(");
				obj!.Accept(this, FuPriority.Argument);
				Write(")[1]");
				break;
			case FuId.PriorityQueueEnqueue:
				Include("heapq");
				Write("heapq.heappush(");
				obj!.Accept(this, FuPriority.Argument);
				Write(", (");
				args[1].Accept(this, FuPriority.Argument);
				Write(", ");
				args[0].Accept(this, FuPriority.Argument);
				Write("))");
				break;
			case FuId.PriorityQueuePeek:
				WritePostfix(obj!, "[0][1]");
				break;
			case FuId.DictionaryAdd:
				WriteDictionaryAdd(obj!, args);
				break;
			case FuId.TextWriterWrite:
				Write("print(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", end=\"\", file=");
				obj!.Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.TextWriterWriteChar:
			case FuId.TextWriterWriteCodePoint:
				WriteMethodCall(obj!, "write(chr", args[0]);
				WriteChar(')');
				break;
			case FuId.TextWriterWriteLine:
				Write("print(");
				if (args.Count == 1) {
					args[0].Accept(this, FuPriority.Argument);
					Write(", ");
				}
				Write("file=");
				obj!.Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.ConsoleReadLine:
				Write("input()");
				break;
			case FuId.ConsoleWrite:
				Write("print(");
				args[0].Accept(this, FuPriority.Argument);
				Write(", end=\"\")");
				break;
			case FuId.ConsoleWriteLine:
				Write("print(");
				if (args.Count == 1)
					args[0].Accept(this, FuPriority.Argument);
				WriteChar(')');
				break;
			case FuId.StringWriterClear:
				WritePostfix(obj!, ".seek(0)");
				WriteNewLine();
				WritePostfix(obj!, ".truncate(0)");
				break;
			case FuId.StringWriterToString:
				WritePostfix(obj!, ".getvalue()");
				break;
			case FuId.BitConverterInt32BitsToSingle:
				WriteBitConverterIntFloat('i', 'f', args[0]);
				break;
			case FuId.BitConverterInt64BitsToDouble:
				WriteBitConverterIntFloat('q', 'd', args[0]);
				break;
			case FuId.BitConverterSingleToInt32Bits:
				WriteBitConverterIntFloat('f', 'i', args[0]);
				break;
			case FuId.BitConverterDoubleToInt64Bits:
				WriteBitConverterIntFloat('d', 'q', args[0]);
				break;
			case FuId.ConvertToBase64String:
				Include("base64");
				Write("base64.b64encode(");
				args[0].Accept(this, FuPriority.Primary);
				WriteSlice(args[1], args[2]);
				Write(").decode(\"utf8\")");
				break;
			case FuId.UTF8GetByteCount:
				Write("len(");
				WritePostfix(args[0], ".encode(\"utf8\"))");
				break;
			case FuId.UTF8GetBytesAlloc:
				WritePostfix(args[0], ".encode(\"utf8\")");
				break;
			case FuId.UTF8GetBytesCopy:
				Write("fubytes = ");
				args[0].Accept(this, FuPriority.Primary);
				WriteLine(".encode(\"utf8\")");
				args[1].Accept(this, FuPriority.Primary);
				WriteChar('[');
				args[2].Accept(this, FuPriority.Argument);
				WriteChar(':');
				StartAdd(args[2]);
				WriteLine("len(fubytes)] = fubytes");
				break;
			case FuId.UTF8GetString:
				args[0].Accept(this, FuPriority.Primary);
				WriteSlice(args[1], args[2]);
				Write(".decode(\"utf8\")");
				break;
			case FuId.EnvironmentGetEnvironmentVariable:
				Include("os");
				WriteCall("os.getenv", args[0]);
				break;
			case FuId.DateTimeOffsetUtcNowToUnixTimeMilliseconds:
				this.TimeNs = true;
				if (parent > FuPriority.Mul)
					WriteChar('(');
				Write("time_ns() // 1000000");
				if (parent > FuPriority.Mul)
					WriteChar(')');
				break;
			case FuId.RegexCompile:
				Write("re.compile(");
				args[0].Accept(this, FuPriority.Argument);
				WritePyRegexOptions(args);
				WriteChar(')');
				break;
			case FuId.RegexEscape:
				Include("re");
				WriteCall("re.escape", args[0]);
				break;
			case FuId.RegexIsMatchStr:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteRegexSearch(args);
				Write(" is not None");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.RegexIsMatchRegex:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				WriteMethodCall(obj!, "search", args[0]);
				Write(" is not None");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.MatchFindStr:
			case FuId.MatchFindRegex:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				obj!.Accept(this, FuPriority.Equality);
				Write(" is not None");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.MatchGetCapture:
				WriteMethodCall(obj!, "group", args[0]);
				break;
			case FuId.JsonElementParse:
				Include("json");
				WriteCall("json.loads", args[0]);
				break;
			case FuId.JsonElementIsObject:
				WriteJsonElementIs(obj!, "dict");
				break;
			case FuId.JsonElementIsArray:
				WriteJsonElementIs(obj!, "list");
				break;
			case FuId.JsonElementIsString:
				WriteJsonElementIs(obj!, "str");
				break;
			case FuId.JsonElementIsNumber:
				WriteJsonElementIs(obj!, "float");
				break;
			case FuId.JsonElementIsBoolean:
				WriteJsonElementIs(obj!, "bool");
				break;
			case FuId.JsonElementIsNull:
				if (parent > FuPriority.Equality)
					WriteChar('(');
				obj!.Accept(this, FuPriority.Equality);
				Write(" is None");
				if (parent > FuPriority.Equality)
					WriteChar(')');
				break;
			case FuId.JsonElementGetObject:
			case FuId.JsonElementGetArray:
			case FuId.JsonElementGetString:
			case FuId.JsonElementGetDouble:
			case FuId.JsonElementGetBoolean:
				obj!.Accept(this, parent);
				break;
			case FuId.MathMethod:
			case FuId.MathIsFinite:
			case FuId.MathIsNaN:
			case FuId.MathLog2:
			case FuId.MathSqrt:
				Include("math");
				Write("math.");
				WriteLowercase(method.Name);
				WriteInParentheses(args);
				break;
			case FuId.MathAbs:
				WriteCall("abs", args[0]);
				break;
			case FuId.MathCeiling:
				Include("math");
				WriteCall("math.ceil", args[0]);
				break;
			case FuId.MathClamp:
				Write("min(max(");
				WriteClampAsMinMax(args);
				break;
			case FuId.MathFusedMultiplyAdd:
				Include("math");
				WriteCall("math.fma", args[0], args[1], args[2]);
				break;
			case FuId.MathIsInfinity:
				Include("math");
				WriteCall("math.isinf", args[0]);
				break;
			case FuId.MathMax:
				WriteCall("max", args[0], args[1]);
				break;
			case FuId.MathMin:
				WriteCall("min", args[0], args[1]);
				break;
			case FuId.MathRound:
				WriteCall("round", args[0]);
				break;
			case FuId.MathTruncate:
				Include("math");
				WriteCall("math.trunc", args[0]);
				break;
			default:
				NotSupported(obj!, method.Name);
				break;
			}
		}

		protected override void WriteResource(string name, int length)
		{
			Write("_FuResource.");
			WriteResourceName(name);
		}

		protected override bool VisitPreCall(FuCallExpr call)
		{
			switch (call.Method.Symbol!.Id) {
			case FuId.MatchFindStr:
				call.Method.Left!.Accept(this, FuPriority.Assign);
				Write(" = ");
				WriteRegexSearch(call.Arguments);
				WriteNewLine();
				return true;
			case FuId.MatchFindRegex:
				call.Method.Left!.Accept(this, FuPriority.Assign);
				Write(" = ");
				WriteMethodCall(call.Arguments[1], "search", call.Arguments[0]);
				WriteNewLine();
				return true;
			default:
				return false;
			}
		}

		protected override void StartTemporaryVar(FuType type)
		{
		}

		protected override void WriteTryParseStatement(FuCallExpr call, FuStatement? onParsed, FuStatement? onFailure)
		{
			Write("try");
			OpenChild();
			call.Method.Left!.Accept(this, FuPriority.Assign);
			Write(" = ");
			Write(call.Method.Symbol!.Id == FuId.FloatTryParse || call.Method.Symbol!.Id == FuId.DoubleTryParse ? "float" : "int");
			WriteInParentheses(call.Arguments);
			WriteNewLine();
			if (onParsed != null)
				FlattenBlock(onParsed!);
			CloseChild();
			Write("except ValueError");
			OpenChild();
			WriteTryParseFailure(call, onFailure);
			CloseChild();
		}

		protected override bool HasInitCode(FuNamedValue def) => def.Type is FuArrayStorageType || (def.Type!.IsFinal() ? !(def.Value is FuLiteralNull) : def.Value != null);

		internal override void VisitExpr(FuExpr statement)
		{
			if (TryWriteTryParse(statement, null, null))
				return;
			if (!(statement is FuVar def) || HasInitCode(def)) {
				WriteTemporaries(statement);
				base.VisitExpr(statement);
			}
		}

		protected override void StartLine()
		{
			base.StartLine();
			this.ChildPass = false;
		}

		protected override void OpenChild()
		{
			WriteCharLine(':');
			this.Indent++;
			this.ChildPass = true;
		}

		protected override void CloseChild()
		{
			if (this.ChildPass)
				WriteLine("pass");
			this.Indent--;
		}

		internal override void VisitLambdaExpr(FuLambdaExpr expr)
		{
			throw new NotImplementedException();
		}

		protected override void WriteAssertCast(FuBinaryExpr expr)
		{
			FuVar def = (FuVar) expr.Right!;
			WriteTypeAndName(def);
			Write(" = ");
			expr.Left.Accept(this, FuPriority.Argument);
			WriteNewLine();
		}

		protected override void WriteAssert(FuAssert statement)
		{
			Write("assert ");
			statement.Cond.Accept(this, FuPriority.Argument);
			if (statement.Message != null) {
				Write(", ");
				statement.Message!.Accept(this, FuPriority.Argument);
			}
			WriteNewLine();
		}

		internal override void VisitBreak(FuBreak statement)
		{
			WriteLine(statement.LoopOrSwitch is FuSwitch ? "raise _CiBreak()" : "break");
		}

		protected override string GetIfNot() => "if not ";

		void WriteInclusiveLimit(FuExpr limit, int increment, string incrementString)
		{
			if (limit is FuLiteralLong literal)
				VisitLiteralLong(literal.Value + increment, FuPriority.Argument);
			else {
				limit.Accept(this, FuPriority.Add);
				Write(incrementString);
			}
		}

		protected override void WriteForRange(FuVar indVar, FuBinaryExpr cond, long rangeStep)
		{
			Write("range(");
			if (rangeStep != 1 || !indVar.Value!.IsLiteralZero()) {
				indVar.Value!.Accept(this, FuPriority.Argument);
				Write(", ");
			}
			switch (cond.Op) {
			case FuToken.Less:
			case FuToken.Greater:
				cond.Right!.Accept(this, FuPriority.Argument);
				break;
			case FuToken.LessOrEqual:
				WriteInclusiveLimit(cond.Right!, 1, " + 1");
				break;
			case FuToken.GreaterOrEqual:
				WriteInclusiveLimit(cond.Right!, -1, " - 1");
				break;
			default:
				throw new NotImplementedException();
			}
			if (rangeStep != 1) {
				Write(", ");
				VisitLiteralLong(rangeStep, FuPriority.Argument);
			}
			WriteChar(')');
		}

		internal override void VisitForeach(FuForeach statement)
		{
			Write("for ");
			WriteName(statement.GetVar());
			FuClassType klass = (FuClassType) statement.Collection.Type!;
			if (klass.Class.TypeParameterCount == 2) {
				Write(", ");
				WriteName(statement.GetValueVar());
				Write(" in ");
				if (klass.Class.Id == FuId.SortedDictionaryClass) {
					Write("sorted(");
					WritePostfix(statement.Collection, ".items())");
				}
				else
					WritePostfix(statement.Collection, ".items()");
			}
			else {
				Write(" in ");
				if (klass.Class.Id == FuId.SortedSetClass)
					WriteCall("sorted", statement.Collection);
				else
					statement.Collection.Accept(this, FuPriority.Argument);
			}
			WriteChild(statement.Body);
		}

		protected override void WriteElseIf()
		{
			Write("el");
		}

		internal override void VisitLock(FuLock statement)
		{
			VisitXcrement(statement.Lock, false, true);
			Write("with ");
			statement.Lock.Accept(this, FuPriority.Argument);
			OpenChild();
			VisitXcrement(statement.Lock, true, true);
			statement.Body.AcceptStatement(this);
			CloseChild();
		}

		protected override void WriteResultVar()
		{
			Write("result");
		}

		void WritePyCaseValue(FuExpr value)
		{
			switch (value) {
			case FuSymbolReference symbol when symbol.Symbol is FuClass klass:
				WriteName(klass);
				Write("()");
				break;
			case FuVar def:
				WriteName(def.Type!.AsClassType().Class);
				Write("() as ");
				WriteNameNotKeyword(def.Name);
				break;
			case FuBinaryExpr when1 when when1.Op == FuToken.When:
				WritePyCaseValue(when1.Left);
				Write(" if ");
				when1.Right!.Accept(this, FuPriority.Argument);
				break;
			default:
				value.Accept(this, FuPriority.Or);
				break;
			}
		}

		void WritePyCaseBody(FuSwitch statement, List<FuStatement> body)
		{
			OpenChild();
			VisitXcrement(statement.Value, true, true);
			WriteFirstStatements(body, FuSwitch.LengthWithoutTrailingBreak(body));
			CloseChild();
		}

		internal override void VisitSwitch(FuSwitch statement)
		{
			bool earlyBreak = statement.Cases.Exists(kase => FuSwitch.HasEarlyBreak(kase.Body)) || FuSwitch.HasEarlyBreak(statement.DefaultBody);
			if (earlyBreak) {
				this.SwitchBreak = true;
				Write("try");
				OpenChild();
			}
			VisitXcrement(statement.Value, false, true);
			Write("match ");
			statement.Value.Accept(this, FuPriority.Argument);
			OpenChild();
			foreach (FuCase kase in statement.Cases) {
				string op = "case ";
				foreach (FuExpr caseValue in kase.Values) {
					Write(op);
					WritePyCaseValue(caseValue);
					op = " | ";
				}
				WritePyCaseBody(statement, kase.Body);
			}
			if (statement.HasDefault()) {
				Write("case _");
				WritePyCaseBody(statement, statement.DefaultBody);
			}
			CloseChild();
			if (earlyBreak) {
				CloseChild();
				Write("except _CiBreak");
				OpenChild();
				CloseChild();
			}
		}

		internal override void VisitThrow(FuThrow statement)
		{
			if (statement.Message != null)
				VisitXcrement(statement.Message!, false, true);
			Write("raise ");
			WriteThrowArgument(statement);
			WriteNewLine();
		}

		void WritePyClass(FuContainerType type)
		{
			WriteNewLine();
			Write("class ");
			WriteName(type);
		}

		internal override void VisitEnumValue(FuConst konst, FuConst? previous)
		{
			WriteUppercaseWithUnderscores(konst.Name);
			Write(" = ");
			VisitLiteralLong(konst.Value!.IntValue(), FuPriority.Argument);
			WriteNewLine();
			WriteDoc(konst.Documentation);
		}

		protected override void WriteEnum(FuEnum enu)
		{
			WritePyClass(enu);
			Include("enum");
			Write(enu is FuEnumFlags ? "(enum.Flag)" : "(enum.Enum)");
			OpenChild();
			WriteDoc(enu.Documentation);
			enu.AcceptValues(this);
			CloseChild();
			this.WrittenTypes.Add(enu);
		}

		protected override void WriteConst(FuConst konst)
		{
			if (konst.Visibility != FuVisibility.Private || konst.Type is FuArrayStorageType) {
				WriteNewLine();
				WriteName(konst);
				Write(" = ");
				konst.Value!.Accept(this, FuPriority.Argument);
				WriteNewLine();
				WriteDoc(konst.Documentation);
			}
		}

		protected override void WriteField(FuField field)
		{
			WriteTypeAndName(field);
			WriteNewLine();
		}

		protected override void WriteMethod(FuMethod method)
		{
			WriteNewLine();
			switch (method.CallType) {
			case FuCallType.Static:
				WriteLine("@staticmethod");
				break;
			case FuCallType.Abstract:
				Include("abc");
				WriteLine("@abc.abstractmethod");
				break;
			default:
				break;
			}
			Write("def ");
			WriteName(method);
			if (method.CallType == FuCallType.Static)
				WriteParameters(method, method.Id != FuId.Main);
			else {
				Write("(self");
				WriteRemainingParameters(method, false, true);
			}
			Write(" -> ");
			if (method.Type!.Id == FuId.VoidType)
				Write("None");
			else
				WriteTypeAnnotation(method.Type!);
			this.CurrentMethod = method;
			OpenChild();
			WritePyDoc(method);
			if (method.Body != null)
				method.Body!.AcceptStatement(this);
			CloseChild();
			this.CurrentMethod = null;
		}

		bool InheritsConstructor(FuClass klass)
		{
			while (klass.Parent is FuClass baseClass) {
				if (NeedsConstructor(baseClass))
					return true;
				klass = baseClass;
			}
			return false;
		}

		protected override void WriteInitField(FuField field)
		{
			if (HasInitCode(field)) {
				Write("self.");
				WriteName(field);
				WriteVarInit(field);
				WriteNewLine();
				WriteInitCode(field);
			}
		}

		protected override void WriteClass(FuClass klass, FuProgram program)
		{
			if (!WriteBaseClass(klass, program))
				return;
			this.WrittenTypes.Remove(klass);
			WritePyClass(klass);
			if (klass.Parent is FuClass baseClass) {
				WriteChar('(');
				WriteName(baseClass);
				WriteChar(')');
			}
			else if (klass.CallType == FuCallType.Abstract) {
				Include("abc");
				Write("(abc.ABC)");
			}
			OpenChild();
			WriteDoc(klass.Documentation);
			if (NeedsConstructor(klass)) {
				WriteNewLine();
				Write("def __init__(self)");
				OpenChild();
				if (klass.Constructor != null)
					WriteDoc(klass.Constructor!.Documentation);
				if (InheritsConstructor(klass)) {
					WriteName(klass.Parent!);
					WriteLine(".__init__(self)");
				}
				WriteConstructorBody(klass);
				CloseChild();
			}
			WriteMembers(klass, true);
			CloseChild();
			this.WrittenTypes.Add(klass);
		}

		void WriteResourceByte(int b)
		{
			Write($"\\x{b:x2}");
		}

		void WriteResources(SortedDictionary<string, List<byte>> resources)
		{
			if (resources.Count == 0)
				return;
			WriteNewLine();
			Write("class _FuResource");
			OpenChild();
			foreach ((string name, List<byte> content) in resources) {
				WriteResourceName(name);
				WriteLine(" = (");
				this.Indent++;
				Write("b\"");
				int i = 0;
				foreach (int b in content) {
					if (i > 0 && (i & 15) == 0) {
						WriteCharLine('"');
						Write("b\"");
					}
					WriteResourceByte(b);
					i++;
				}
				WriteLine("\" )");
				this.Indent--;
			}
			CloseChild();
		}

		void WriteMain(FuMethod main)
		{
			WriteNewLine();
			WriteLine("if __name__ == \"__main__\":");
			WriteChar('\t');
			if (main.Type!.Id == FuId.IntType)
				Write("sys.exit(");
			WriteName(main.Parent!);
			Write(".main(");
			if (main.Parameters.Count() == 1)
				Write("sys.argv[1:]");
			if (main.Type!.Id == FuId.IntType)
				WriteChar(')');
			WriteCharLine(')');
		}

		public override void WriteProgram(FuProgram program, string outputFile, string namespace_)
		{
			this.WrittenTypes.Clear();
			this.WrittenTypes.Add(program.System.ExceptionClass);
			this.TimeNs = false;
			this.SwitchBreak = false;
			OpenStringWriter();
			WriteTypes(program);
			CreateFile(null, outputFile);
			WriteTopLevelNatives(program);
			if (program.Main != null && (program.Main!.Type!.Id == FuId.IntType || program.Main!.Parameters.Count() == 1))
				Include("sys");
			WriteIncludes("import ", "");
			if (this.TimeNs)
				WriteLine("from time import time_ns");
			if (this.SwitchBreak) {
				WriteNewLine();
				WriteLine("class _CiBreak(Exception): pass");
			}
			CloseStringWriter();
			WriteResources(program.Resources);
			if (program.Main != null)
				WriteMain(program.Main!);
			CloseFile();
		}
	}
}
